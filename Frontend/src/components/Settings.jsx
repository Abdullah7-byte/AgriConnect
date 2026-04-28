import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCog, faUser, faLock, faBell, faShieldAlt, faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const Settings = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('profile');
    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
    });
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });
    const [notifications, setNotifications] = useState({
        emailNotifications: true,
        orderUpdates: true,
        marketplaceNews: false,
    });

    useEffect(() => {
        const fetchUserData = async () => {
            try {
                const userId = localStorage.getItem('UserId');
                const farmerId = localStorage.getItem('FarmerId');
                const token = localStorage.getItem('token');

                if (userId && token) {
                    const response = await axios.get(
                        `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/getCurrentUser?UserId=${userId}`,
                        { headers: { Authorization: `Bearer ${token}` } }
                    );
                    setUserData(response.data.userData);
                    setFormData({
                        firstName: response.data.userData.firstName || '',
                        lastName: response.data.userData.lastName || '',
                        email: response.data.userData.email || '',
                        phone: response.data.userData.phone || '',
                    });
                } else if (farmerId && token) {
                    const response = await axios.get(
                        `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/currentFarmerData?FarmerID=${farmerId}`,
                        { headers: { Authorization: `Bearer ${token}` } }
                    );
                    setUserData(response.data.farmerData);
                    setFormData({
                        firstName: response.data.farmerData.firstName || '',
                        lastName: response.data.farmerData.lastName || '',
                        email: response.data.farmerData.email || '',
                        phone: response.data.farmerData.phone || '',
                    });
                }
                setLoading(false);
            } catch (error) {
                console.error('Error fetching user data:', error);
                toast.error('Failed to load user data');
                setLoading(false);
            }
        };

        fetchUserData();
    }, []);

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handlePasswordChange = (e) => {
        const { name, value } = e.target;
        setPasswordData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleNotificationChange = (key) => {
        setNotifications(prev => ({
            ...prev,
            [key]: !prev[key]
        }));
    };

    const handleUpdateProfile = async () => {
        try {
            const userId = localStorage.getItem('UserId');
            const farmerId = localStorage.getItem('FarmerId');
            const token = localStorage.getItem('token');

            if (userId) {
                await axios.put(
                    `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/updateUser?UserId=${userId}`,
                    formData,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
            } else if (farmerId) {
                await axios.put(
                    `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/updateFarmer?FarmerId=${farmerId}`,
                    formData,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
            }
            toast.success('Profile updated successfully');
        } catch (error) {
            console.error('Error updating profile:', error);
            toast.error('Failed to update profile');
        }
    };

    const handleChangePassword = async () => {
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }

        try {
            const userId = localStorage.getItem('UserId');
            const farmerId = localStorage.getItem('FarmerId');
            const token = localStorage.getItem('token');

            if (userId) {
                await axios.put(
                    `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/changePassword?UserId=${userId}`,
                    {
                        currentPassword: passwordData.currentPassword,
                        newPassword: passwordData.newPassword,
                    },
                    { headers: { Authorization: `Bearer ${token}` } }
                );
            } else if (farmerId) {
                await axios.put(
                    `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/changePassword?FarmerId=${farmerId}`,
                    {
                        currentPassword: passwordData.currentPassword,
                        newPassword: passwordData.newPassword,
                    },
                    { headers: { Authorization: `Bearer ${token}` } }
                );
            }
            toast.success('Password changed successfully');
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (error) {
            console.error('Error changing password:', error);
            toast.error('Failed to change password');
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <p className="text-xl text-gray-600">Loading settings...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="mb-8 flex items-center">
                    <button
                        onClick={() => navigate(-1)}
                        className="mr-4 p-2 hover:bg-gray-200 rounded-lg transition"
                    >
                        <FontAwesomeIcon icon={faArrowLeft} className="text-gray-600" />
                    </button>
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                            <FontAwesomeIcon icon={faCog} className="mr-3 text-green-600" />
                            Settings
                        </h1>
                        <p className="text-gray-600 mt-1">Manage your account preferences</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {/* Sidebar Navigation */}
                    <div className="md:col-span-1">
                        <nav className="space-y-2">
                            <button
                                onClick={() => setActiveTab('profile')}
                                className={`w-full text-left px-4 py-3 rounded-lg flex items-center transition ${
                                    activeTab === 'profile'
                                        ? 'bg-green-600 text-white'
                                        : 'bg-white text-gray-700 hover:bg-gray-100'
                                }`}
                            >
                                <FontAwesomeIcon icon={faUser} className="mr-3" />
                                Profile
                            </button>
                            <button
                                onClick={() => setActiveTab('password')}
                                className={`w-full text-left px-4 py-3 rounded-lg flex items-center transition ${
                                    activeTab === 'password'
                                        ? 'bg-green-600 text-white'
                                        : 'bg-white text-gray-700 hover:bg-gray-100'
                                }`}
                            >
                                <FontAwesomeIcon icon={faLock} className="mr-3" />
                                Password
                            </button>
                            <button
                                onClick={() => setActiveTab('notifications')}
                                className={`w-full text-left px-4 py-3 rounded-lg flex items-center transition ${
                                    activeTab === 'notifications'
                                        ? 'bg-green-600 text-white'
                                        : 'bg-white text-gray-700 hover:bg-gray-100'
                                }`}
                            >
                                <FontAwesomeIcon icon={faBell} className="mr-3" />
                                Notifications
                            </button>
                            <button
                                onClick={() => setActiveTab('security')}
                                className={`w-full text-left px-4 py-3 rounded-lg flex items-center transition ${
                                    activeTab === 'security'
                                        ? 'bg-green-600 text-white'
                                        : 'bg-white text-gray-700 hover:bg-gray-100'
                                }`}
                            >
                                <FontAwesomeIcon icon={faShieldAlt} className="mr-3" />
                                Security
                            </button>
                        </nav>
                    </div>

                    {/* Content Area */}
                    <div className="md:col-span-3">
                        {/* Profile Settings */}
                        {activeTab === 'profile' && (
                            <div className="bg-white rounded-lg shadow p-6">
                                <h2 className="text-2xl font-semibold text-gray-900 mb-6">Profile Settings</h2>
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                First Name
                                            </label>
                                            <input
                                                type="text"
                                                name="firstName"
                                                value={formData.firstName}
                                                onChange={handleFormChange}
                                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Last Name
                                            </label>
                                            <input
                                                type="text"
                                                name="lastName"
                                                value={formData.lastName}
                                                onChange={handleFormChange}
                                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Email
                                        </label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleFormChange}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Phone
                                        </label>
                                        <input
                                            type="tel"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleFormChange}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                        />
                                    </div>
                                    <button
                                        onClick={handleUpdateProfile}
                                        className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition font-medium"
                                    >
                                        Update Profile
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Password Settings */}
                        {activeTab === 'password' && (
                            <div className="bg-white rounded-lg shadow p-6">
                                <h2 className="text-2xl font-semibold text-gray-900 mb-6">Change Password</h2>
                                <div className="space-y-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Current Password
                                        </label>
                                        <input
                                            type="password"
                                            name="currentPassword"
                                            value={passwordData.currentPassword}
                                            onChange={handlePasswordChange}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            New Password
                                        </label>
                                        <input
                                            type="password"
                                            name="newPassword"
                                            value={passwordData.newPassword}
                                            onChange={handlePasswordChange}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Confirm Password
                                        </label>
                                        <input
                                            type="password"
                                            name="confirmPassword"
                                            value={passwordData.confirmPassword}
                                            onChange={handlePasswordChange}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                                        />
                                    </div>
                                    <button
                                        onClick={handleChangePassword}
                                        className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition font-medium"
                                    >
                                        Change Password
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Notifications Settings */}
                        {activeTab === 'notifications' && (
                            <div className="bg-white rounded-lg shadow p-6">
                                <h2 className="text-2xl font-semibold text-gray-900 mb-6">Notification Preferences</h2>
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-lg font-medium text-gray-900">Email Notifications</h3>
                                            <p className="text-sm text-gray-600">Receive email updates about your account</p>
                                        </div>
                                        <button
                                            onClick={() => handleNotificationChange('emailNotifications')}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                                                notifications.emailNotifications ? 'bg-green-600' : 'bg-gray-300'
                                            }`}
                                        >
                                            <span
                                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                                                    notifications.emailNotifications ? 'translate-x-6' : 'translate-x-1'
                                                }`}
                                            />
                                        </button>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-lg font-medium text-gray-900">Order Updates</h3>
                                            <p className="text-sm text-gray-600">Get notified about your orders</p>
                                        </div>
                                        <button
                                            onClick={() => handleNotificationChange('orderUpdates')}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                                                notifications.orderUpdates ? 'bg-green-600' : 'bg-gray-300'
                                            }`}
                                        >
                                            <span
                                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                                                    notifications.orderUpdates ? 'translate-x-6' : 'translate-x-1'
                                                }`}
                                            />
                                        </button>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-lg font-medium text-gray-900">Marketplace News</h3>
                                            <p className="text-sm text-gray-600">Receive news about new products and offers</p>
                                        </div>
                                        <button
                                            onClick={() => handleNotificationChange('marketplaceNews')}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                                                notifications.marketplaceNews ? 'bg-green-600' : 'bg-gray-300'
                                            }`}
                                        >
                                            <span
                                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                                                    notifications.marketplaceNews ? 'translate-x-6' : 'translate-x-1'
                                                }`}
                                            />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Security Settings */}
                        {activeTab === 'security' && (
                            <div className="bg-white rounded-lg shadow p-6">
                                <h2 className="text-2xl font-semibold text-gray-900 mb-6">Security Settings</h2>
                                <div className="space-y-6">
                                    <div className="border-l-4 border-blue-500 bg-blue-50 p-4">
                                        <h3 className="text-lg font-medium text-blue-900">Two-Factor Authentication</h3>
                                        <p className="text-sm text-blue-800 mt-2">Add an extra layer of security to your account</p>
                                        <button className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
                                            Enable 2FA
                                        </button>
                                    </div>
                                    <div className="border-l-4 border-green-500 bg-green-50 p-4">
                                        <h3 className="text-lg font-medium text-green-900">Active Sessions</h3>
                                        <p className="text-sm text-green-800 mt-2">1 active session on this device</p>
                                        <button className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition">
                                            Logout All Devices
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;
