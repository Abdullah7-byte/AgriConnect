import React, { useState, useEffect, useRef } from "react";
import ReactMarkdown from 'react-markdown';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const Chatbot = () => {
  const [messageHistory, setMessageHistory] = useState([]);
  const [userInput, setUserInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messageHistory]);

  const handleInputChange = (e) => setUserInput(e.target.value);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (userInput.trim() === "") return;
    setLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userInput })
      });
      if (!resp.ok) throw new Error('Chatbot request failed');
      const data = await resp.json();
      const text = data.text || 'No response';
      setMessageHistory(prev => [
        ...prev,
        { role: "user", parts: [{ text: userInput }] },
        { role: "model", parts: [{ text }] },
      ]);
    } catch (error) {
      setMessageHistory(prev => [
        ...prev,
        { role: "user", parts: [{ text: userInput }] },
        { role: "model", parts: [{ text: 'Sorry, chatbot is currently unavailable.' }] },
      ]);
    }
    setLoading(false);
    setUserInput("");
  };

  // ── styles ────────────────────────────────────────────────────
  const pageStyle = {
    minHeight: '100vh',
    background: '#D1D5DB',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  };

  const boxStyle = isMaximized
    ? {
        position: 'fixed', inset: 0, zIndex: 9999,
        background: '#F3F4F6',
        display: 'flex', flexDirection: 'column',
        padding: 24,
      }
    : {
        background: '#F3F4F6',
        borderRadius: 12,
        boxShadow: '0 4px 24px rgba(0,0,0,0.15)',
        padding: 24,
        width: '100%',
        maxWidth: 900,
        display: 'flex',
        flexDirection: 'column',
      };

  const maxBtnStyle = {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '8px 16px',
    background: '#16A34A',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 600,
    boxShadow: '0 2px 8px rgba(22,163,74,0.4)',
    flexShrink: 0,
  };

  const chatAreaStyle = {
    overflowY: 'auto',
    flex: isMaximized ? 1 : 'none',
    maxHeight: isMaximized ? undefined : 380,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    marginBottom: 4,
  };

  return (
    <div style={pageStyle}>
      <div style={boxStyle}>

        {/* ── Header ── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, borderBottom: '1.5px solid #E5E7EB', paddingBottom: 14 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1F2937', margin: 0 }}>🌿 Agro-Chat</h1>
          <button style={maxBtnStyle} onClick={() => setIsMaximized(p => !p)}>
            {isMaximized
              ? <><span style={{ fontSize: 16 }}>⊡</span> Minimize</>
              : <><span style={{ fontSize: 16 }}>⛶</span> Maximize</>
            }
          </button>
        </div>

        {/* ── Input ── */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
          <input
            type="text"
            placeholder="Ask me anything related to farming…"
            value={userInput}
            onChange={handleInputChange}
            style={{ flex: 1, border: '1.5px solid #D1D5DB', borderRadius: 8, padding: '8px 14px', fontSize: 14, outline: 'none' }}
          />
          <button
            type="submit"
            style={{ background: '#3B82F6', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 22px', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}
          >
            Send
          </button>
        </form>

        {/* ── Chat history ── */}
        <div style={chatAreaStyle}>
          {messageHistory.map((message, index) => (
            <div key={index} style={{ display: 'flex', flexDirection: message.role === 'model' ? 'row-reverse' : 'row', gap: 8 }}>
              <div style={{
                padding: '10px 14px', borderRadius: 10, maxWidth: '75%',
                background: message.role === 'model' ? '#3B82F6' : '#E5E7EB',
                color: message.role === 'model' ? '#fff' : '#1F2937',
              }}>
                <span style={{ fontWeight: 700, fontSize: 12, textTransform: 'capitalize', display: 'block', marginBottom: 4 }}>
                  {message.role === 'model' ? 'AgroChat' : 'You'}:
                </span>
                {message.parts.map((part, i) => (
                  <ReactMarkdown key={i}>{part.text}</ReactMarkdown>
                ))}
              </div>
            </div>
          ))}

          {/* Skeleton loader */}
          {loading && (
            <div style={{ display: 'flex', flexDirection: 'row-reverse' }}>
              <div style={{ background: '#3B82F6', borderRadius: 10, padding: '10px 14px', maxWidth: '60%' }}>
                <span style={{ fontWeight: 700, fontSize: 12, color: '#fff', display: 'block', marginBottom: 6 }}>AgroChat:</span>
                {[1,2,3].map(i => (
                  <div key={i} style={{ height: 8, background: 'rgba(255,255,255,0.4)', borderRadius: 4, marginBottom: 6 }} />
                ))}
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </div>
    </div>
  );
};

export default Chatbot;