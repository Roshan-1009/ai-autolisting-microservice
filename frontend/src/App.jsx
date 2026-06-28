import { useState } from 'react';
import './App.css';

// The Sandbox Simulator Data
const testCases = [
  {
    id: 1,
    name: "Surreal Design Oversized Creator Tshirt",
    category: "Apparel",
    condition: 4,
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=800", // Placeholder for a real shirt
  },
  {
    id: 2,
    name: "Vintage 90s Windbreaker Jacket",
    category: "Apparel",
    condition: 3,
    image: "https://images.unsplash.com/photo-1559551409-dadc959f76b8?auto=format&fit=crop&q=80&w=800", 
  },
  {
    id: 3,
    name: "Custom Mechanical Keyboard - Blue Switches",
    category: "Electronics",
    condition: 2,
    image: "https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&q=80&w=800",
  }
];

function App() {
  const [activeImage, setActiveImage] = useState(testCases[0].image);
  const [itemName, setItemName] = useState(testCases[0].name);
  const [category, setCategory] = useState(testCases[0].category);
  const [condition, setCondition] = useState(testCases[0].condition);

  const [loading, setLoading] = useState(false);
  const [resultData, setResultData] = useState(null);
  const [error, setError] = useState(null);

  // Auto-fill form when a user clicks a test case image
  const handleTestCaseClick = (testItem) => {
    setActiveImage(testItem.image);
    setItemName(testItem.name);
    setCategory(testItem.category);
    setCondition(testItem.condition);
    setResultData(null); // Reset previous outputs
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResultData(null);

    try {
      const response = await fetch('http://127.0.0.1:8000/generate-listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item_name: itemName, category, item_condition: condition }),
      });

      if (!response.ok) throw new Error('API failed. High demand or connection issue.');

      const data = await response.json();
      if (data.status === 'success') {
        setResultData(data);
      } else {
        throw new Error('Invalid response structure.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="merch-layout">
      {/* Sleek Minimalist Navbar */}
      <nav className="merch-nav">
        <div className="logo">AUTO-LISTING / AI</div>
        <div className="nav-links">
          <span>PORTFOLIO SIMULATOR</span>
          <span className="join-us">GITHUB</span>
        </div>
      </nav>

      <div className="split-view">
        {/* LEFT SIDE: Image Simulator Gallery */}
        <div className="gallery-section">
          <div className="main-image-container">
            <img src={activeImage} alt="Selected Item" className="main-image" />
          </div>
          <div className="thumbnail-strip">
            {testCases.map((item) => (
              <img 
                key={item.id}
                src={item.image}
                alt={item.name}
                className={`thumbnail ${activeImage === item.image ? 'active' : ''}`}
                onClick={() => handleTestCaseClick(item)}
              />
            ))}
          </div>
          <p className="helper-text">↑ Click a test case to populate simulator data</p>
        </div>

        {/* RIGHT SIDE: The Generator Engine */}
        <div className="engine-section">
          <div className="engine-header">
            <h1>Listing Generator</h1>
            <p className="subtitle">Dynamic context injection via MySQL & Gemini</p>
          </div>

          <form onSubmit={handleSubmit} className="merch-form">
            <input 
              type="text" 
              value={itemName} 
              onChange={(e) => setItemName(e.target.value)} 
              placeholder="Item Name" 
              required 
            />
            
            <div className="row-inputs">
              <select value={category} onChange={(e) => setCategory(e.target.value)} required>
                <option value="Apparel">Apparel</option>
                <option value="Shoes">Shoes</option>
                <option value="Electronics">Electronics</option>
                <option value="Accessories">Accessories</option>
              </select>

              <select value={condition} onChange={(e) => setCondition(parseInt(e.target.value))} required>
                <option value={1}>Condition: 1/4 (Poor)</option>
                <option value={2}>Condition: 2/4 (Fair)</option>
                <option value={3}>Condition: 3/4 (Good)</option>
                <option value={4}>Condition: 4/4 (Mint)</option>
              </select>
            </div>

            <button type="submit" className="merch-btn" disabled={loading}>
              {loading ? 'GENERATING...' : 'CREATE LISTING'}
            </button>
          </form>

          {error && <div className="error-box">{error}</div>}

          {/* AI Output Rendered like a Product Page Detail */}
          {resultData && (
            <div className="generated-output fade-in">
              <div className="db-badge">
                DATABASE CONTEXT USED: ${resultData.historical_average_used.toFixed(2)}
              </div>
              <h2 className="ai-title">{resultData.ai_listing.title}</h2>
              <div className="ai-price">${resultData.ai_listing.suggested_price.toFixed(2)}</div>
              
              <div className="accordion">
                <div className="accordion-title">AI DESCRIPTION <span>+</span></div>
                <div className="ai-desc">{resultData.ai_listing.description}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;