import React, { useState, useEffect } from "react";
import { FaSearch, FaMapMarkerAlt, FaCloudSunRain } from "react-icons/fa";

const WeatherDashboard = ({ pincode }) => {
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  const apiKey = import.meta.env.VITE_OPENWEATHER_API_KEY || 'f6dcc2219c6e247b0004b48622d11fd2';
  const countryCode = "IN";

  useEffect(() => {
    // Automatically fetch if pincode is provided by parent component
    if (pincode) {
      fetchWeatherData(pincode, true);
    } else {
      // Default to New Delhi if no pincode is provided
      fetchWeatherData("New Delhi", false);
    }
  }, [pincode]);

  const fetchWeatherData = async (query, isZip) => {
    setLoading(true);
    setError(null);
    try {
      const qParam = isZip ? `zip=${query},${countryCode}` : `q=${query},${countryCode}`;
      
      const weatherRes = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?${qParam}&appid=${apiKey}&units=metric`
      );
      if (!weatherRes.ok) throw new Error("Location not found");
      const weatherData = await weatherRes.json();
      setWeather(weatherData);

      const forecastRes = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?${qParam}&appid=${apiKey}&units=metric`
      );
      if (!forecastRes.ok) throw new Error("Forecast not found");
      const forecastData = await forecastRes.json();
      
      // Filter for approximately 12:00 PM readings each day
      const dailyForecast = forecastData.list.filter((reading) =>
        reading.dt_txt.includes("12:00:00")
      );
      setForecast(dailyForecast);
    } catch (err) {
      setError(err.message);
      setWeather(null);
    }
    setLoading(false);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const isZip = /^\d+$/.test(searchQuery);
    fetchWeatherData(searchQuery, isZip);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${day}/${month}`;
  };

  return (
    <div className="w-full min-h-[90vh] flex flex-col justify-center items-center bg-gradient-to-br from-green-800 to-emerald-900 p-4 md:p-8">
      
      {/* Search Bar */}
      <div className="max-w-4xl w-full mb-6">
        <form onSubmit={handleSearch} className="flex gap-2 bg-white/20 p-2 rounded-xl backdrop-blur-sm border border-white/30 shadow-xl">
          <div className="relative flex-grow">
            <FaMapMarkerAlt className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/70" />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by City name or Pincode (e.g. Pune or 411001)"
              className="w-full pl-10 pr-4 py-3 bg-white/10 text-white placeholder-white/60 border-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-white/50 text-lg transition-all"
            />
          </div>
          <button 
            type="submit"
            className="px-6 py-3 bg-white/20 hover:bg-white/30 text-white font-semibold rounded-lg flex items-center gap-2 transition-all"
          >
            <FaSearch /> Search
          </button>
        </form>
      </div>

      <div className="max-w-4xl w-full p-8 bg-white/10 backdrop-blur-md rounded-2xl shadow-2xl text-white border border-white/20">
        
        {loading ? (
          <div className="flex flex-col justify-center items-center h-64">
            <FaCloudSunRain className="text-6xl animate-bounce mb-4 opacity-80 text-white" />
            <p className="text-xl font-medium tracking-wide">Fetching Meteorological Data...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col justify-center items-center h-64 text-red-200">
            <p className="text-2xl font-semibold mb-2">Error: {error}</p>
            <p>Please check the spelling of your city or enter a valid 6-digit Indian Pincode.</p>
          </div>
        ) : weather ? (
          <div className="animate-fade-in">
            {/* Header */}
            <div className="text-center mb-8 border-b border-white/20 pb-6 mt-4">
              <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-2 text-white">{weather.name}</h2>
              <p className="text-xl text-green-100">{new Date().toLocaleDateString("en-IN", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
              
              <div className="flex justify-center items-center gap-6 mt-6 bg-black/20 inline-flex px-6 py-3 rounded-full">
                <p className="text-lg font-medium text-white">🍃 Wind: <span className="font-bold">{weather.wind.speed} km/h</span></p>
                <div className="w-px h-6 bg-white/30"></div>
                <p className="text-lg font-medium text-white">💧 Humidity: <span className="font-bold">{weather.main.humidity}%</span></p>
              </div>
            </div>

            {/* Main Temperature and Weather Icon */}
            <div className="flex flex-col md:flex-row justify-between items-center mb-10 px-4 md:px-12">
              <div className="flex items-center gap-6 md:gap-10">
                <div className="bg-white/20 p-4 rounded-full shadow-inner">
                  <img
                    src={`http://openweathermap.org/img/wn/${weather.weather[0].icon}@4x.png`}
                    alt="Weather Icon"
                    className="w-28 h-28 drop-shadow-lg scale-110"
                  />
                </div>
                <div>
                  <p className="text-7xl md:text-8xl font-black drop-shadow-md text-white">{Math.round(weather.main.temp)}°</p>
                  <p className="text-2xl font-medium capitalize text-green-200 mt-2">{weather.weather[0].description}</p>
                </div>
              </div>
              
              <div className="mt-8 md:mt-0 flex gap-6 md:flex-col items-center md:items-end justify-center">
                <div className="text-center md:text-right bg-black/20 px-6 py-3 rounded-xl border border-white/10">
                  <p className="text-green-200 text-sm uppercase tracking-wider mb-1">Low</p>
                  <p className="text-3xl font-bold text-white">{Math.round(weather.main.temp_min)}°C</p>
                </div>
                <div className="text-center md:text-right bg-black/20 px-6 py-3 rounded-xl border border-white/10">
                  <p className="text-green-200 text-sm uppercase tracking-wider mb-1">High</p>
                  <p className="text-3xl font-bold text-white">{Math.round(weather.main.temp_max)}°C</p>
                </div>
              </div>
            </div>

            {/* 5-Day Forecast */}
            {forecast.length > 0 && (
              <div className="pt-6">
                <h3 className="text-xl font-semibold mb-4 text-green-100 flex items-center gap-2">
                  <FaCloudSunRain /> 5-Day Forecast
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {forecast.map((day, index) => (
                    <div key={index} className="bg-gradient-to-b from-white/10 to-transparent p-4 rounded-2xl flex flex-col items-center hover:bg-white/20 transition-colors border border-white/10 shadow-sm">
                      <p className="font-semibold text-lg text-green-100">{formatDate(day.dt_txt)}</p>
                      <img
                        src={`http://openweathermap.org/img/wn/${day.weather[0].icon}@2x.png`}
                        alt="Weather Icon"
                        className="w-16 h-16 drop-shadow-md my-2"
                      />
                      <p className="text-2xl font-bold text-white">{Math.round(day.main.temp)}°</p>
                      <p className="text-xs text-green-200 capitalize mt-1 text-center">{day.weather[0].description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default WeatherDashboard;
