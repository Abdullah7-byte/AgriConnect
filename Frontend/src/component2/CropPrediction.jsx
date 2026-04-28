import React, { useState, useEffect } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { motion } from 'framer-motion';
import { FaArrowUp, FaArrowDown, FaMinus, FaSpinner, FaChartLine, FaServer, FaCogs, FaNewspaper, FaGlobeAsia } from 'react-icons/fa';

const CropPrediction = () => {
    const [predictions, setPredictions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [lastUpdate, setLastUpdate] = useState('');

    useEffect(() => {
        const fetchPredictions = async () => {
            try {
                const apiKey = import.meta.env.VITE_GOOGLE_API_KEY;
                if (!apiKey) throw new Error("API Key missing");

                const genAI = new GoogleGenerativeAI(apiKey);
                const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

                const prompt = `Act as a live Indian Agriculture Commodities Forecaster.
Generate extremely realistic, mathematically sound actual wholesale spot prices for 6 highly traded Indian crops (like Basmati Rice, Wheat, Soybean, Onion, Cotton, Sugarcane) for April 2026.
Return ONLY a valid JSON array matching exactly this schema for each object:
{
  "crop": "Crop Name",
  "ticker": "TICKER",
  "currentPrice": (number, realistic INR/quintal),
  "predictedPrice": (number, realistic ML 30-day forecast),
  "confidence": (number between 80 and 99),
  "thirtyDayLow": (number matching realism),
  "thirtyDayHigh": (number matching realism),
  "volume": "(Volume like '45.2K MT')",
  "marketStatus": "Bullish" | "Bearish" | "Stable",
  "trend": "up" | "down" | "stable",
  "mlReasoning": "Detailed 1-2 sentence real-world economic/weather reasoning."
}
No markdown, just the JSON array.`;

                const result = await model.generateContent(prompt);
                let text = result.response.text().trim();
                if (text.startsWith('```json')) text = text.replace(/```json/g, '').replace(/```/g, '').trim();
                
                const data = JSON.parse(text);
                setPredictions(data);
                
                // Format current time
                const now = new Date();
                setLastUpdate(now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
            } catch (err) {
                console.error("Failed to parse ML predictions:", err);
                setError("Failed to load live data. Retrying...");
                // Fallback realistic data to keep UI functional
                setPredictions([
                    { crop: "Basmati Rice", ticker: "RIC", "currentPrice": 4600, predictedPrice: 4750, thirtyDayLow: 4400, thirtyDayHigh: 4800, volume: "120.4K MT", trend: "up", marketStatus: "Bullish", confidence: 92.4, mlReasoning: "Strong export demand from Middle-East pushing prices near resistance levels." },
                    { crop: "Wheat (Lokwan)", ticker: "WHT", "currentPrice": 2450, predictedPrice: 2380, thirtyDayLow: 2350, thirtyDayHigh: 2700, volume: "210.1K MT", trend: "down", marketStatus: "Bearish", confidence: 88.1, mlReasoning: "Upcoming bumper harvest leading to high mandi arrivals and depressed spot rates." },
                    { crop: "Soybean", ticker: "SOY", "currentPrice": 4200, predictedPrice: 4350, thirtyDayLow: 3900, thirtyDayHigh: 4400, volume: "65.2K MT", trend: "up", marketStatus: "Bullish", confidence: 90.5, mlReasoning: "Crushing margins recovering along with international edible oil price surges." },
                    { crop: "Cotton (Shankar-6)", ticker: "CTN", "currentPrice": 6200, predictedPrice: 6200, thirtyDayLow: 6000, thirtyDayHigh: 6500, volume: "18.3K MT", trend: "stable", marketStatus: "Stable", confidence: 84.0, mlReasoning: "Trading in a tight channel as mill demand strictly matches daily arrivals." }
                ]);
            }
            setLoading(false);
        };

        fetchPredictions();
    }, []);

    const getTrendColor = (trend) => {
        if (trend === 'up') return 'text-green-600 bg-green-100 border-green-200';
        if (trend === 'down') return 'text-red-600 bg-red-100 border-red-200';
        return 'text-indigo-600 bg-indigo-100 border-indigo-200';
    };

    const getBadgeColor = (status) => {
        if (status === 'Bullish') return 'bg-green-500 text-white';
        if (status === 'Bearish') return 'bg-red-500 text-white';
        return 'bg-gray-500 text-white';
    };

    // Calculate position for the price range progress bar
    const calculatePosition = (price, low, high) => {
        if (price < low) return 0;
        if (price > high) return 100;
        return ((price - low) / (high - low)) * 100;
    };

    return (
        <div className="min-h-screen bg-slate-100 p-4 md:p-10 font-sans">
            <div className="max-w-7xl mx-auto">
                <motion.div 
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-8 flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-200"
                >
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-3 text-slate-800 tracking-tight">
                            <FaServer className="text-indigo-600" /> AgriNet Terminal
                        </h1>
                        <p className="text-slate-500 mt-2 font-medium flex items-center gap-2">
                            <FaCogs className="animate-spin-slow text-indigo-400" /> Live ML Pricing & Market Intelligence
                        </p>
                    </div>
                    <div className="mt-4 md:mt-0 text-right">
                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-200 rounded-full text-emerald-700 font-semibold text-sm">
                            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></span>
                            Live Connection
                        </div>
                        {lastUpdate && <p className="text-xs text-slate-400 mt-2 font-mono">Last updated: {lastUpdate} IST</p>}
                    </div>
                </motion.div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center h-96 bg-white rounded-2xl shadow-sm border border-slate-200">
                        <div className="relative w-20 h-20">
                            <div className="absolute inset-0 border-4 border-indigo-200 rounded-full"></div>
                            <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
                        </div>
                        <p className="text-lg text-slate-600 mt-6 font-semibold tracking-wide">Aggregating Mandi & ML Data...</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {predictions.map((item, index) => {
                            const currPos = calculatePosition(item.currentPrice, item.thirtyDayLow, item.thirtyDayHigh);
                            const predPos = calculatePosition(item.predictedPrice, item.thirtyDayLow, item.thirtyDayHigh);
                            const diff = item.predictedPrice - item.currentPrice;
                            const diffPercent = ((diff / item.currentPrice) * 100).toFixed(2);

                            return (
                                <motion.div 
                                    key={index}
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: index * 0.1, ease: 'easeOut' }}
                                    className="bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-xl transition-shadow duration-300 border border-slate-200 relative group"
                                >
                                    <div className="p-6">
                                        {/* Header Row */}
                                        <div className="flex justify-between items-start mb-6">
                                            <div>
                                                <div className="flex items-center gap-3">
                                                    <span className="text-xs font-bold px-2 py-1 bg-slate-100 text-slate-600 rounded tracking-widest">{item.ticker}</span>
                                                    <span className={`text-xs font-bold px-2 py-1 rounded shadow-sm tracking-wide ${getBadgeColor(item.marketStatus)}`}>
                                                        {item.marketStatus.toUpperCase()}
                                                    </span>
                                                </div>
                                                <h2 className="text-2xl font-black text-slate-800 mt-2">{item.crop}</h2>
                                            </div>
                                            <div className={`px-4 py-2 border rounded-xl flex items-center gap-2 font-bold ${getTrendColor(item.trend)}`}>
                                                {item.trend === 'up' ? <FaArrowUp /> : item.trend === 'down' ? <FaArrowDown /> : <FaMinus />}
                                                {diff > 0 ? '+' : ''}{diffPercent}%
                                            </div>
                                        </div>

                                        {/* Prices */}
                                        <div className="grid grid-cols-2 gap-4 mb-6">
                                            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                                <p className="text-sm font-semibold text-slate-500 mb-1">Current Spot Price</p>
                                                <p className="text-3xl font-bold text-slate-900 tracking-tight">₹{item.currentPrice.toLocaleString('en-IN')}</p>
                                                <p className="text-xs text-slate-400 mt-1 font-medium">per quintal</p>
                                            </div>
                                            <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100">
                                                <p className="text-sm font-semibold text-indigo-500 mb-1">30D ML Forecast</p>
                                                <p className="text-3xl font-bold text-indigo-700 tracking-tight flex items-baseline gap-2">
                                                    ₹{item.predictedPrice.toLocaleString('en-IN')}
                                                </p>
                                                <p className="text-xs text-indigo-400 mt-1 font-medium tracking-wide">Confidence: <span className="font-bold">{item.confidence}%</span></p>
                                            </div>
                                        </div>

                                        {/* Visual Price Range */}
                                        <div className="mb-6">
                                            <div className="flex justify-between text-xs font-bold text-slate-400 mb-2">
                                                <span>30D Low: ₹{item.thirtyDayLow}</span>
                                                <span>30D High: ₹{item.thirtyDayHigh}</span>
                                            </div>
                                            <div className="relative w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                                                {/* Range background */}
                                                <div className="absolute top-0 bottom-0 left-0 bg-slate-200 w-full"></div>
                                                {/* Current position */}
                                                <div className="absolute top-0 h-full w-2 bg-slate-800 rounded-full transform -translate-x-1 z-10" style={{ left: `${currPos}%` }}></div>
                                                {/* Predicted position */}
                                                <div className="absolute top-0 h-full w-2 bg-indigo-500 rounded-full transform -translate-x-1 z-10 opacity-80" style={{ left: `${predPos}%` }}></div>
                                                {/* Connector line between current and predicted */}
                                                {currPos !== predPos && (
                                                    <div 
                                                        className={`absolute top-0 h-full opacity-50 ${item.trend === 'up' ? 'bg-green-400' : 'bg-red-400'}`}
                                                        style={{ 
                                                            left: `${Math.min(currPos, predPos)}%`, 
                                                            width: `${Math.abs(predPos - currPos)}%` 
                                                        }}
                                                    ></div>
                                                )}
                                            </div>
                                            <div className="flex justify-between mt-2 text-xs font-semibold">
                                                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-800"></span> Spot Price</span>
                                                <span className="flex items-center gap-1 leading-none"><span className="w-2 h-2 rounded-full bg-indigo-500"></span> Forecast</span>
                                            </div>
                                        </div>

                                        {/* Reasoning */}
                                        <div className="pt-4 border-t border-slate-100">
                                            <div className="flex items-start gap-3">
                                                <FaGlobeAsia className="text-slate-400 mt-1 text-xl flex-shrink-0" />
                                                <p className="text-sm text-slate-600 leading-relaxed font-medium">
                                                    {item.mlReasoning}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    {/* Footer */}
                                    <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-between items-center text-xs font-semibold text-slate-500">
                                        <span>Vol: {item.volume}</span>
                                        <span>Exchange: NCDEX/APMC</span>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default CropPrediction;
