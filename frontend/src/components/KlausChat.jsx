import React, { useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  LineChart, Line, ScatterChart, Scatter, PieChart, Pie, Cell 
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

const KlausChat = () => {
  const [query, setQuery] = useState("");
  const [vizData, setVizData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSearch = async () => {
    if (!query) return;
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/chat-viz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });
      
      const data = await response.json();
      if (data.error) throw new Error(data.error);
      
      setVizData(data);
    } catch (err) {
      setError(err.message);
      setVizData(null);
    } finally {
      setLoading(false);
    }
  };

  const renderChart = () => {
    const { chart_type } = vizData.action;
    const data = vizData.chart_data;

    switch (chart_type) {
      case 'line':
        return (
          <LineChart data={data}>
            <XAxis dataKey="name" stroke="#666" />
            <YAxis stroke="#666" />
            <Tooltip />
            <Line type="monotone" dataKey="value" stroke="#8884d8" strokeWidth={2} />
          </LineChart>
        );
      case 'scatter':
        return (
          <ScatterChart data={data}>
            <XAxis dataKey="name" name="category" stroke="#666" />
            <YAxis dataKey="value" name="amount" stroke="#666" />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} />
            <Scatter name="Data" data={data} fill="#8884d8" />
          </ScatterChart>
        );
      case 'pie':
        return (
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        );
      default: // bar
        return (
          <BarChart data={data}>
            <XAxis dataKey="name" stroke="#666" />
            <YAxis stroke="#666" />
            <Tooltip />
            <Bar dataKey="value" fill="#82ca9d" radius={[4, 4, 0, 0]} />
          </BarChart>
        );
    }
  };

  return (
    <div className="klaus-card">
      <div className="klaus-input-wrapper">
        <div className="klaus-avatar">🧐</div>
        <input 
          className="klaus-input"
          value={query} 
          onChange={(e) => setQuery(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="Ask Klaus: 'Compare total sales across regions'..."
        />
        <button className="klaus-button" onClick={handleSearch} disabled={loading}>
          {loading ? <span className="spinner"></span> : "Consult"}
        </button>
      </div>

      {error && <div className="klaus-error">⚠️ {error}</div>}

      {vizData && (
        <div className="klaus-response animate-slide-up">
          <div className="klaus-meta">
            <span className="badge">Klaus Analysis</span>
            <h4>{vizData.action.aggregation.toUpperCase()} of {vizData.action.value} by {vizData.action.category}</h4>
          </div>
          
          <div className="klaus-chart-container">
            <ResponsiveContainer width="100%" height={300}>
              {renderChart()}
            </ResponsiveContainer>
          </div>

          {vizData.insight && (
            <div className="klaus-insight">
              <strong>Klaus's Take:</strong> {vizData.insight}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default KlausChat;