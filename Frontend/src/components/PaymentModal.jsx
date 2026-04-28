import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const PaymentModal = ({ isOpen, onClose, orderDetails, onPaymentSuccess }) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState(null);

    // Load Razorpay script dynamically
    useEffect(() => {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        document.body.appendChild(script);
        return () => {
            if (script) {
                document.body.removeChild(script);
            }
        };
    }, []);

    const handlePayment = async () => {
        if (!orderDetails || !window.Razorpay) {
            setError('Payment system not initialized');
            return;
        }

        setIsProcessing(true);
        setError(null);

        try {
            const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
            const razorpayKeyId = import.meta.env.VITE_RAZORPAY_KEY_ID;

            if (!razorpayKeyId) {
                throw new Error('Razorpay Key ID not configured');
            }

            // Step 1: Create order on backend
            const orderResponse = await axios.post(`${API_BASE_URL}/create-razorpay-order`, {
                amount: orderDetails.price,
                currency: 'INR',
                orderId: orderDetails._id,
                userType: 'User',
                userId: orderDetails.buyerId,
            });

            if (!orderResponse.data.success) {
                throw new Error(orderResponse.data.message || 'Failed to create order');
            }

            const { razorpayOrderId, amount, currency } = orderResponse.data.data;

            // Step 2: Initialize Razorpay Checkout
            const options = {
                key: razorpayKeyId,
                amount: amount * 100, // Amount in paise
                currency: currency,
                name: 'AgriConnect',
                description: `Purchase of ${orderDetails.title}`,
                order_id: razorpayOrderId,
                prefill: {
                    email: localStorage.getItem('userEmail') || '',
                    contact: localStorage.getItem('userPhone') || '',
                },
                notes: {
                    orderId: orderDetails._id,
                    productTitle: orderDetails.title,
                    quantity: orderDetails.quantity,
                },
                theme: {
                    color: '#16A34A', // Green color for AgriConnect
                },
                handler: async (paymentResponse) => {
                    try {
                        // Step 3: Verify payment on backend
                        const verifyResponse = await axios.post(
                            `${API_BASE_URL}/verify-payment`,
                            {
                                razorpayOrderId: paymentResponse.razorpay_order_id,
                                razorpayPaymentId: paymentResponse.razorpay_payment_id,
                                razorpaySignature: paymentResponse.razorpay_signature,
                                orderId: orderDetails._id,
                                userType: 'User',
                                userId: orderDetails.buyerId,
                            }
                        );

                        if (verifyResponse.data.success) {
                            toast.success('Payment successful! Order confirmed.');
                            setIsProcessing(false);
                            
                            // Call success callback and close modal
                            if (onPaymentSuccess) {
                                onPaymentSuccess(verifyResponse.data.data);
                            }
                            onClose();
                        } else {
                            throw new Error(verifyResponse.data.message || 'Payment verification failed');
                        }
                    } catch (verifyError) {
                        console.error('Payment verification error:', verifyError);
                        toast.error('Payment verified but failed to confirm. Please contact support.');
                        setError('Payment verification failed');
                        setIsProcessing(false);
                    }
                },
                modal: {
                    ondismiss: () => {
                        toast.error('Payment cancelled');
                        setIsProcessing(false);
                    },
                },
            };

            const razorpayInstance = new window.Razorpay(options);
            
            razorpayInstance.on('payment.failed', (response) => {
                console.error('Payment failed:', response.error);
                toast.error(`Payment failed: ${response.error.description}`);
                setError(response.error.description);
                setIsProcessing(false);
            });

            razorpayInstance.open();
        } catch (error) {
            console.error('Payment error:', error);
            const errorMessage = error.response?.data?.message || error.message || 'Payment initialization failed';
            toast.error(errorMessage);
            setError(errorMessage);
            setIsProcessing(false);
        }
    };

    if (!isOpen || !orderDetails) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full mx-4">
                {/* Header */}
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">Payment Details</h2>
                    <button
                        onClick={onClose}
                        disabled={isProcessing}
                        className="text-gray-500 hover:text-gray-700 text-2xl"
                    >
                        ×
                    </button>
                </div>

                {/* Order Summary */}
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                    <div className="space-y-3">
                        <div className="flex justify-between">
                            <span className="text-gray-600">Product</span>
                            <span className="font-semibold text-gray-800">{orderDetails.title}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-600">Quantity</span>
                            <span className="font-semibold text-gray-800">{orderDetails.quantity} units</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-600">Rate</span>
                            <span className="font-semibold text-gray-800">₹{orderDetails.price}</span>
                        </div>
                        <div className="border-t pt-3 flex justify-between">
                            <span className="font-bold text-gray-800">Total Amount</span>
                            <span className="font-bold text-green-600 text-lg">₹{orderDetails.price}</span>
                        </div>
                    </div>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-6">
                        <p className="text-red-700 text-sm">{error}</p>
                    </div>
                )}

                {/* Security Notice */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-6">
                    <p className="text-blue-700 text-xs">
                        🔒 Your payment is secure. We use Razorpay for safe transactions.
                    </p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        disabled={isProcessing}
                        className="flex-1 bg-gray-200 text-gray-800 py-3 rounded-lg font-semibold hover:bg-gray-300 transition disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handlePayment}
                        disabled={isProcessing}
                        className="flex-1 bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {isProcessing ? (
                            <>
                                <div className="animate-spin">⌛</div>
                                Processing...
                            </>
                        ) : (
                            `Pay ₹${orderDetails.price}`
                        )}
                    </button>
                </div>

                {/* Test Info */}
                <div className="mt-6 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-yellow-800 text-xs font-semibold mb-2">📝 Test Payment Details:</p>
                    <div className="text-yellow-700 text-xs mb-2">
                        <strong>Card:</strong><br/>
                        Number: <code>4111 1111 1111 1111</code><br />
                        Expiry: Any future date<br />
                        CVV: Any 3 digits
                    </div>
                    <div className="text-yellow-700 text-xs border-t border-yellow-200 pt-2">
                        <strong>UPI:</strong><br/>
                        VPA: <code>success@razorpay</code> (for successful payment)<br/>
                        VPA: <code>failure@razorpay</code> (for failed payment)
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PaymentModal;
