import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import ReactMarkdown from 'react-markdown';
import { FaComments, FaTimes, FaPaperPlane, FaExpand, FaCompress } from 'react-icons/fa';

const FloatingChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [messageHistory, setMessageHistory] = useState([]);
  const [userInput, setUserInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Initialize Gemini with safety check
  const apiKey = import.meta.env.VITE_GOOGLE_API_KEY || "";
  const genAI = new GoogleGenerativeAI(apiKey);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messageHistory, isOpen]);

  const toggleChat = () => setIsOpen(!isOpen);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (userInput.trim() === "") return;

    const currentInput = userInput;
    setMessageHistory(prev => [...prev, { role: "user", text: currentInput }]);
    setUserInput("");
    setLoading(true);

    try {
      if (!apiKey) {
        throw new Error("Google API key is missing. Please set VITE_GOOGLE_API_KEY in your .env file.");
      }

      // Use the gemini model
      const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });
      
      // Formatting context to instruct it to be a farming assistant
      const prompt = `You are exclusively an expert farming assistant named Agro-Chat. 
Be helpful, concise, and friendly. Answer the following user query about farming/agriculture:
User: ${currentInput}`;
      
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      
      setMessageHistory(prev => [...prev, { role: "model", text }]);
    } catch (error) {
      console.error("Chatbot Error:", error);
      setMessageHistory(prev => [...prev, { role: "model", text: `Sorry, an error occurred while connecting to the AI. Error details: ${error.message}` }]);
    }

    setLoading(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {isOpen && (
        <div className={`bg-white rounded-xl shadow-2xl flex flex-col overflow-hidden mb-4 border border-gray-200 ${
          isMaximized
            ? 'fixed inset-0 z-[9999] rounded-none mb-0 w-full h-full'
            : 'w-80 sm:w-96 h-[500px]'
        }`}>
          {/* Header */}
          <div className="bg-green-600 text-white p-4 flex justify-between items-center shadow-md z-10">
            <div className="font-bold flex items-center gap-2 text-lg">
              <FaComments /> Agro-Chat
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsMaximized(p => !p)}
                title={isMaximized ? 'Minimize' : 'Maximize'}
                className="text-gray-200 hover:text-white transition"
              >
                {isMaximized ? <FaCompress size={16} /> : <FaExpand size={16} />}
              </button>
              <button onClick={toggleChat} className="text-gray-200 hover:text-white transition">
                <FaTimes size={18} />
              </button>
            </div>
          </div>
          
          {/* Chat Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {messageHistory.length === 0 && (
              <div className="text-center text-gray-500 mt-10">
                Hi! Ask me anything related to farming.
              </div>
            )}
            {messageHistory.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-3 rounded-2xl shadow-sm ${msg.role === 'user' ? 'bg-green-600 text-white rounded-br-none' : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none'}`}>
                  <ReactMarkdown 
                    className={`prose prose-sm max-w-none ${msg.role === 'user' ? 'prose-invert' : ''}`}
                    components={{ p: ({node, ...props}) => <span {...props} /> }}
                  >
                    {msg.text}
                  </ReactMarkdown>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white text-gray-800 max-w-[80%] p-4 rounded-2xl rounded-bl-none border border-gray-100 shadow-sm">
                  <div className="flex space-x-2 items-center h-4">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce" style={{animationDelay: '0.4s'}}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input Area */}
          <div className="bg-white p-3 border-t">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <input 
                type="text" 
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="Type your question..."
                className="flex-1 px-4 py-2 bg-gray-100 border-transparent rounded-full focus:outline-none focus:bg-white focus:border-green-500 focus:ring-2 focus:ring-green-500 transition-all text-sm"
              />
              <button 
                type="submit" 
                disabled={loading}
                className="bg-green-600 text-white p-3 rounded-full hover:bg-green-700 transition disabled:opacity-50 flex items-center justify-center h-10 w-10 shadow-md"
              >
                <FaPaperPlane size={14} className={userInput ? 'translate-x-[-1px] translate-y-[1px]' : ''} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Toggle Button */}
      {!isOpen && (
        <button 
          onClick={toggleChat}
          className="bg-green-600 hover:bg-green-700 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-[0_4px_14px_0_rgba(22,163,74,0.39)] transition-transform hover:scale-110 active:scale-95 animate-bounce-slow"
        >
          <FaComments size={26} />
        </button>
      )}
    </div>
  );
};

export default FloatingChatbot;
