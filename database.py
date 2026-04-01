import sqlite3
from datetime import datetime

class Database:
    def __init__(self):
        self.conn = sqlite3.connect('urls.db', check_same_thread=False)
        self.init_db()
    
    def init_db(self):
        cursor = self.conn.cursor()
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS urls (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                short_code TEXT UNIQUE NOT NULL,
                original_url TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                clicks INTEGER DEFAULT 0
            )
        ''')
        
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS analytics (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                short_code TEXT NOT NULL,
                clicked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        self.conn.commit()
    
    def save_url(self, short_code, original_url):
        cursor = self.conn.cursor()
        cursor.execute('INSERT INTO urls (short_code, original_url) VALUES (?, ?)', 
                      (short_code, original_url))
        self.conn.commit()
        return cursor.lastrowid
    
    def get_url(self, short_code):
        cursor = self.conn.cursor()
        cursor.execute('SELECT original_url, clicks FROM urls WHERE short_code = ?', 
                      (short_code,))
        return cursor.fetchone()
    
    def increment_clicks(self, short_code):
        cursor = self.conn.cursor()
        cursor.execute('UPDATE urls SET clicks = clicks + 1 WHERE short_code = ?', 
                      (short_code,))
        self.conn.commit()
    
    def record_click(self, short_code):
        cursor = self.conn.cursor()
        cursor.execute('INSERT INTO analytics (short_code) VALUES (?)', (short_code,))
        self.conn.commit()
    
    def get_stats(self, short_code):
        cursor = self.conn.cursor()
        
        # Get URL info
        cursor.execute('SELECT original_url, clicks, created_at FROM urls WHERE short_code = ?', 
                      (short_code,))
        url_data = cursor.fetchone()
        
        if not url_data:
            return None
        
        # Get clicks in last 7 days
        cursor.execute('''
            SELECT DATE(clicked_at) as date, COUNT(*) as count
            FROM analytics
            WHERE short_code = ? AND clicked_at >= DATE('now', '-7 days')
            GROUP BY DATE(clicked_at)
            ORDER BY date
        ''', (short_code,))
        clicks_by_date = cursor.fetchall()
        
        return {
            'original_url': url_data[0],
            'total_clicks': url_data[1],
            'created_at': url_data[2],
            'clicks_by_date': [{'date': row[0], 'count': row[1]} for row in clicks_by_date]
        }
    
    def get_recent_urls(self, limit=5):
        cursor = self.conn.cursor()
        cursor.execute('''
            SELECT short_code, original_url, clicks, created_at 
            FROM urls 
            ORDER BY created_at DESC 
            LIMIT ?
        ''', (limit,))
        return cursor.fetchall()