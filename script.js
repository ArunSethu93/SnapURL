const API_BASE = 'http://localhost:5000';

// DOM Elements
const urlInput = document.getElementById('urlInput');
const shortenBtn = document.getElementById('shortenBtn');
const resultDiv = document.getElementById('result');
const shortUrlInput = document.getElementById('shortUrl');
const copyBtn = document.getElementById('copyBtn');
const statsLink = document.getElementById('statsLink');
const statsSection = document.getElementById('statsSection');
const statsContent = document.getElementById('statsContent');
const recentUrlsDiv = document.getElementById('recentUrls');

// Current short code for stats
let currentShortCode = null;

// Load recent URLs on startup
loadRecentURLs();

// Event Listeners
shortenBtn.addEventListener('click', shortenURL);
copyBtn.addEventListener('click', copyToClipboard);
urlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') shortenURL();
});

async function shortenURL() {
    const url = urlInput.value.trim();
    
    if (!url) {
        showToast('Please enter a URL', 'error');
        return;
    }
    
    // Simple URL validation
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        showToast('URL must start with http:// or https://', 'error');
        return;
    }
    
    shortenBtn.disabled = true;
    shortenBtn.textContent = 'Shortening...';
    
    try {
        const response = await fetch(`${API_BASE}/api/shorten`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Failed to shorten URL');
        }
        
        // Display result
        shortUrlInput.value = data.short_url;
        currentShortCode = data.short_code;
        statsLink.href = `#${data.short_code}`;
        resultDiv.classList.remove('hidden');
        
        // Load stats for this URL
        loadStats(data.short_code);
        
        // Clear input
        urlInput.value = '';
        
        // Reload recent URLs
        loadRecentURLs();
        
        showToast('URL shortened successfully!', 'success');
        
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        shortenBtn.disabled = false;
        shortenBtn.textContent = 'Shorten';
    }
}

async function loadStats(shortCode) {
    try {
        const response = await fetch(`${API_BASE}/api/stats/${shortCode}`);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Failed to load stats');
        }
        
        displayStats(data);
        statsSection.classList.remove('hidden');
        
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

function displayStats(stats) {
    const createdDate = new Date(stats.created_at).toLocaleDateString();
    
    statsContent.innerHTML = `
        <div class="stat-item">
            <span class="stat-label">Original URL:</span>
            <span class="stat-value">${truncateUrl(stats.original_url, 50)}</span>
        </div>
        <div class="stat-item">
            <span class="stat-label">Total Clicks:</span>
            <span class="stat-value highlight">${stats.total_clicks}</span>
        </div>
        <div class="stat-item">
            <span class="stat-label">Created:</span>
            <span class="stat-value">${createdDate}</span>
        </div>
        ${stats.clicks_by_date && stats.clicks_by_date.length > 0 ? `
            <div class="chart-container">
                <div class="chart-title">📈 Last 7 Days Clicks</div>
                <div class="chart-bars">
                    ${stats.clicks_by_date.map(day => `
                        <div class="chart-bar-item">
                            <div class="chart-bar-label">${day.date}</div>
                            <div class="chart-bar-fill" style="width: ${Math.max(4, (day.count / Math.max(...stats.clicks_by_date.map(d => d.count), 1)) * 100)}%"></div>
                            <div class="chart-bar-value">${day.count}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : '<div class="stat-item"><span class="stat-value">No clicks yet</span></div>'}
    `;
}

async function loadRecentURLs() {
    try {
        const response = await fetch(`${API_BASE}/api/recent`);
        const urls = await response.json();
        
        if (urls.length === 0) {
            recentUrlsDiv.innerHTML = '<p style="color: #999; text-align: center;">No URLs shortened yet</p>';
            return;
        }
        
        recentUrlsDiv.innerHTML = urls.map(url => `
            <div class="recent-item">
                <div class="recent-info">
                    <div class="recent-short">${window.location.origin}/${url.short_code}</div>
                    <div class="recent-original">${truncateUrl(url.original_url, 60)}</div>
                </div>
                <div class="recent-stats">
                    <div class="recent-clicks">${url.clicks} clicks</div>
                    <div class="recent-date">${new Date(url.created_at).toLocaleDateString()}</div>
                </div>
            </div>
        `).join('');
        
        // Add click handler to each recent item
        document.querySelectorAll('.recent-short').forEach((el, index) => {
            el.style.cursor = 'pointer';
            el.onclick = () => {
                const shortCode = urls[index].short_code;
                loadStats(shortCode);
                statsSection.classList.remove('hidden');
                statsLink.href = `#${shortCode}`;
                window.scrollTo({ top: statsSection.offsetTop, behavior: 'smooth' });
            };
        });
        
    } catch (error) {
        console.error('Error loading recent URLs:', error);
        recentUrlsDiv.innerHTML = '<p style="color: #999; text-align: center;">Failed to load recent URLs</p>';
    }
}

async function copyToClipboard() {
    const text = shortUrlInput.value;
    
    try {
        await navigator.clipboard.writeText(text);
        showToast('Copied to clipboard!', 'success');
        
        // Visual feedback
        copyBtn.textContent = 'Copied!';
        setTimeout(() => {
            copyBtn.textContent = 'Copy';
        }, 2000);
        
    } catch (err) {
        showToast('Failed to copy', 'error');
    }
}

// Stats link click handler
statsLink.addEventListener('click', (e) => {
    e.preventDefault();
    if (currentShortCode) {
        loadStats(currentShortCode);
        statsSection.classList.remove('hidden');
        window.scrollTo({ top: statsSection.offsetTop, behavior: 'smooth' });
    }
});

function truncateUrl(url, length) {
    if (url.length <= length) return url;
    return url.substring(0, length) + '...';
}

function showToast(message, type) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.remove('hidden');
    
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}