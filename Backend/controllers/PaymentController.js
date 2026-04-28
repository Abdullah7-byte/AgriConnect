const Razorpay = require('razorpay');
const crypto = require('crypto');
const { Farmer, User } = require('../connect/SchemaDb');

// Initialize Razorpay with credentials from .env
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/**
 * Create Razorpay Order
 * Called when user initiates payment
 * POST /create-razorpay-order
 */
const createOrder = async (req, res) => {
    try {
        const { amount, currency = 'INR', orderId, userType, userId } = req.body;

        // Validate required fields
        if (!amount || !orderId || !userType || !userId) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: amount, orderId, userType, userId'
            });
        }

        // Validate amount is a positive number
        if (amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Amount must be greater than 0'
            });
        }

        // Create Razorpay order
        const razorpayOrder = await razorpay.orders.create({
            amount: Math.round(amount * 100), // Convert to paise (smallest unit)
            currency: currency,
            receipt: `rcpt_${orderId.toString().slice(-10)}_${Date.now()}`,
            notes: {
                orderId: orderId,
                userId: userId,
                userType: userType
            }
        });

        // Update order in database with razorpayOrderId
        if (userType === 'User') {
            await User.findByIdAndUpdate(
                userId,
                {
                    $set: {
                        'myOrder.$[elem].razorpayOrderId': razorpayOrder.id
                    }
                },
                {
                    arrayFilters: [{ 'elem._id': orderId }],
                    new: true
                }
            );
        } else if (userType === 'Farmer') {
            await Farmer.findByIdAndUpdate(
                userId,
                {
                    $set: {
                        'order.$[elem].razorpayOrderId': razorpayOrder.id
                    }
                },
                {
                    arrayFilters: [{ 'elem._id': orderId }],
                    new: true
                }
            );
        }

        res.status(200).json({
            success: true,
            message: 'Order created successfully',
            data: {
                razorpayOrderId: razorpayOrder.id,
                amount: amount,
                currency: currency,
                keyId: process.env.RAZORPAY_KEY_ID
            }
        });
    } catch (error) {
        console.error('Error creating Razorpay order:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create payment order',
            error: error.message
        });
    }
};

/**
 * Verify Razorpay Payment
 * Called when payment is completed
 * POST /verify-payment
 * CRITICAL: This endpoint verifies the signature to prevent tampering
 */
const verifyPayment = async (req, res) => {
    try {
        const {
            razorpayOrderId,
            razorpayPaymentId,
            razorpaySignature,
            orderId,
            userType,
            userId
        } = req.body;

        // Validate required fields
        if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
            return res.status(400).json({
                success: false,
                message: 'Missing payment verification details'
            });
        }

        // Verify signature (CRITICAL SECURITY CHECK)
        const body = razorpayOrderId + '|' + razorpayPaymentId;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(body)
            .digest('hex');

        if (expectedSignature !== razorpaySignature) {
            console.warn('⚠️ Signature verification failed for order:', orderId);
            return res.status(400).json({
                success: false,
                message: 'Payment verification failed - Invalid signature'
            });
        }

        // Signature verified - Update order in database
        let updatedOrder;

        if (userType === 'User') {
            updatedOrder = await User.findByIdAndUpdate(
                userId,
                {
                    $set: {
                        'myOrder.$[elem].razorpayPaymentId': razorpayPaymentId,
                        'myOrder.$[elem].paymentStatus': 'Success',
                        'myOrder.$[elem].transactionId': razorpayPaymentId,
                        'myOrder.$[elem].paidAt': new Date(),
                        'myOrder.$[elem].status': 'Accepted'
                    }
                },
                {
                    arrayFilters: [{ 'elem._id': orderId }],
                    new: true
                }
            );
        } else if (userType === 'Farmer') {
            updatedOrder = await Farmer.findByIdAndUpdate(
                userId,
                {
                    $set: {
                        'order.$[elem].razorpayPaymentId': razorpayPaymentId,
                        'order.$[elem].paymentStatus': 'Success',
                        'order.$[elem].transactionId': razorpayPaymentId,
                        'order.$[elem].paidAt': new Date(),
                        'order.$[elem].status': 'Accepted'
                    }
                },
                {
                    arrayFilters: [{ 'elem._id': orderId }],
                    new: true
                }
            );
        }

        if (!updatedOrder) {
            return res.status(400).json({
                success: false,
                message: 'Failed to update order in database'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Payment verified successfully',
            data: {
                razorpayPaymentId: razorpayPaymentId,
                orderId: orderId
            }
        });
    } catch (error) {
        console.error('Error verifying payment:', error);
        res.status(500).json({
            success: false,
            message: 'Payment verification error',
            error: error.message
        });
    }
};

/**
 * Get Payment Status
 * GET /payment-status/:orderId/:userType/:userId
 */
const getPaymentStatus = async (req, res) => {
    try {
        const { orderId, userType, userId } = req.params;

        if (!orderId || !userType || !userId) {
            return res.status(400).json({
                success: false,
                message: 'Missing required parameters'
            });
        }

        let order;

        if (userType === 'User') {
            const user = await User.findById(userId);
            order = user?.myOrder?.find(o => o._id.toString() === orderId);
        } else if (userType === 'Farmer') {
            const farmer = await Farmer.findById(userId);
            order = farmer?.order?.find(o => o._id.toString() === orderId);
        }

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                orderId: order._id,
                paymentStatus: order.paymentStatus,
                razorpayPaymentId: order.razorpayPaymentId,
                amount: order.price,
                paidAt: order.paidAt,
                orderStatus: order.status
            }
        });
    } catch (error) {
        console.error('Error fetching payment status:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching payment status',
            error: error.message
        });
    }
};

module.exports = {
    createOrder,
    verifyPayment,
    getPaymentStatus
};
