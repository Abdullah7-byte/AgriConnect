import { faSeedling } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import axios from 'axios';
import React, { useEffect, useState } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import PaymentModal from './PaymentModal';

const isValidURL = (urlString) => {
  try {
    new URL(urlString);
    return true;
  } catch (_) {
    return false;
  }
};

// Safely get the first farmLocation entry or fall back to an empty object
const getFarmLocation = (product) => {
  if (Array.isArray(product.farmLocation) && product.farmLocation.length > 0) {
    return product.farmLocation[0];
  }
  return {};
};

function Marketplace() {
  const [products, setProducts] = useState([]);
  const [farmerData, setFarmerData] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentOrderDetails, setPaymentOrderDetails] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/market_product`);
        const products = response.data?.data;
        const farms = response.data?.farmerData;

        if (products && products.length > 0) {
          setProducts(products);
        } else {
          console.log('No products found');
        }

        if (farms && farms.length > 0) {
          setFarmerData(farms);
        } else {
          console.log('No farmers found');
        }

        setLoading(false);
      } catch (err) {
        console.error('Error in fetching', err);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleRequestToBuy = (product) => {
    setSelectedProduct(product);
    setShowModal(true);
  };

  const handleConfirmPurchase = async () => {
    const UserID = localStorage.getItem('UserId');
    const FarmerID = localStorage.getItem('FarmerId');
    const Token = localStorage.getItem('token');

    if (FarmerID) {
      toast.error('To place an order, please log in as a User. You are currently logged in as a Farmer.');
      setShowModal(false);
      return;
    }

    if (UserID && Token) {
      try {
        if (UserID === selectedProduct.farmerId) {
          toast.error("You can't buy your own product");
          setShowModal(false);
          return;
        }

        // Create order in database first
        const loc = getFarmLocation(selectedProduct);
        const farmLocationPayload = loc.district ? [loc] : [];

        const AddOrderInUserOrders = await axios.post(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/myOrderUpdateUser?BuyerId=${UserID}`, {
          farmerId: selectedProduct.farmerId,
          buyerId: UserID,
          title: selectedProduct.title,
          price: selectedProduct.rate,
          quantity: quantity,
          farmLocation: farmLocationPayload,
          status: 'Order Placed',
          paymentStatus: 'Pending',
          buyRequests: 'Requested',
        });

        const orderId = AddOrderInUserOrders.data.newOrderID;

        // Also create order in farmer's orders
        const buy = await axios.post(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/buyRequest?SellerId=${selectedProduct.farmerId}`, {
          farmerId: selectedProduct.farmerId,
          buyerId: UserID,
          userOrder: orderId,
          title: selectedProduct.title,
          price: selectedProduct.rate,
          quantity: quantity,
          status: 'Order Placed',
          paymentStatus: 'Pending',
          buyRequests: 'Requested',
        });

        if (buy.status === 200 && AddOrderInUserOrders.status === 200) {
          // Store order ID in localStorage for PaymentModal
          localStorage.setItem('currentOrderId', orderId);
          
          // Prepare payment order details
          const paymentDetails = {
            _id: orderId,
            title: selectedProduct.title,
            price: parseFloat(selectedProduct.rate) * quantity,
            quantity: quantity,
            buyerId: UserID,
            farmerId: selectedProduct.farmerId,
          };

          setPaymentOrderDetails(paymentDetails);
          setShowPaymentModal(true);
          setShowModal(false);
        } else {
          toast.error('Failed to send buy request');
          setShowModal(false);
        }
      } catch (err) {
        console.error('Error', err);
        toast.error('An error occurred while processing your request');
        setShowModal(false);
      }
    } else {
      toast.error('Please sign up to buy anything');
      setShowModal(false);
    }
  };

  const handlePaymentSuccess = async (paymentData) => {
    try {
      toast.success('Payment and order confirmed! Farmer will process your order soon.');
      // Refresh product list if needed
      setQuantity(1);
      setSelectedProduct(null);
      // Clear stored order ID
      localStorage.removeItem('currentOrderId');
    } catch (err) {
      console.error('Error in payment success handler:', err);
    }
  };

  const handleModalClose = (e) => {
    if (e.target === e.currentTarget) {
      setShowModal(false);
    }
  };

  return (
    <div className="min-h-screen bg-green-700 pt-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 p-4">
      {loading
        ? Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="bg-white p-4 rounded-lg shadow-lg">
              <Skeleton height={150} />
              <Skeleton count={3} style={{ marginTop: '1rem' }} />
            </div>
          ))
        : products.map((product, index) => (
            <div
              key={index}
              className="bg-white p-4 rounded-lg shadow-lg transition-transform transform hover:-translate-y-2 hover:shadow-2xl hover:scale-105 duration-300"
            >
              {isValidURL(product.imageURL) ? (
                <img
                  src={product.imageURL}
                  alt={product.title || 'Product Image'}
                  className="shadow-xl w-full max-h-36 object-cover rounded"
                />
              ) : (
                <FontAwesomeIcon className="w-full h-24 text-green-600" icon={faSeedling} />
              )}
              <h3 className="text-xl font-semibold mt-4 text-gray-800">{product.title}</h3>
              <p className="text-gray-600 mt-2">{product.description}</p>
              <p className="text-green-700 font-bold mt-3">Rs: {product.rate} per kg</p>
              <p className="text-gray-500 text-sm mt-1">
                <span className="font-medium">Farm Location: </span>
                {Array.isArray(product.farmLocation) && product.farmLocation.length > 0
                  ? product.farmLocation.map((loc, k) => (
                      <li key={k}>
                        {loc.state}, District- {loc.district} Pincode-{loc.pincode}
                      </li>
                    ))
                  : <span className="text-gray-400">Location not specified</span>
                }
              </p>
              <button
                onClick={() => handleRequestToBuy(product)}
                className="mt-4 bg-green-600 text-white py-2 px-5 rounded-full hover:bg-green-500 focus:outline-none transition-colors duration-300"
              >
                Request to Buy
              </button>
            </div>
          ))}

      {showModal && selectedProduct && (
        <div
          className="fixed inset-0 bg-gray-800 bg-opacity-75 flex justify-center items-center"
          onClick={handleModalClose}
        >
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold mb-4">Buy {selectedProduct.title}</h2>
            <p className="text-gray-600 mb-4">Price: Rs {selectedProduct.rate} per kg</p>

            <label className="block text-gray-700 font-medium mb-2">Quantity</label>
            <input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              min="1"
              className="w-full border border-gray-300 rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
            <p className="text-gray-500 pl-2">in kg</p>

            <div className="flex justify-end space-x-4 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmPurchase}
                className="bg-green-700 text-white px-4 py-2 rounded hover:bg-green-800 transition-colors"
              >
                Proceed to Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => {
          setShowPaymentModal(false);
          setPaymentOrderDetails(null);
        }}
        orderDetails={paymentOrderDetails}
        onPaymentSuccess={handlePaymentSuccess}
      />

      <Toaster />
    </div>
  );
}

export default Marketplace;
