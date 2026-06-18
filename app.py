import time
import requests
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_DURATION = 300  # 5 minutes in seconds

# Simple in-memory cache
_cache = {
    "data": None,
    "last_updated": 0
}

def parse_release_notes(xml_content):
    """
    Parses the BigQuery release notes XML feed, segmenting
    each entry's HTML by <h3> tags so that individual updates 
    (Feature, Deprecation, etc.) can be displayed and selected.
    """
    root = ET.fromstring(xml_content)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    parsed_updates = []
    
    for entry in root.findall('atom:entry', ns):
        date_str = entry.find('atom:title', ns).text
        entry_id = entry.find('atom:id', ns).text
        
        link_el = entry.find('atom:link', ns)
        link = link_el.attrib.get('href') if link_el is not None else ""
        
        updated_str = entry.find('atom:updated', ns).text
        
        content_el = entry.find('atom:content', ns)
        if content_el is None or not content_el.text:
            continue
            
        soup = BeautifulSoup(content_el.text, 'html.parser')
        
        # Segment by <h3> headers
        h3_elements = soup.find_all('h3')
        
        if not h3_elements:
            # Fallback for entries with no <h3> headers
            parsed_updates.append({
                'id': entry_id,
                'date': date_str,
                'updated': updated_str,
                'link': link,
                'type': 'General',
                'html': str(soup),
                'text': soup.get_text().strip()
            })
        else:
            for i, h3 in enumerate(h3_elements):
                update_type = h3.get_text().strip()
                
                # Collect sibling elements until the next <h3>
                sibling_htmls = []
                sibling_texts = []
                curr = h3.next_sibling
                
                while curr and curr.name != 'h3':
                    if curr.name:
                        sibling_htmls.append(str(curr))
                        sibling_texts.append(curr.get_text())
                    elif isinstance(curr, str) and curr.strip():
                        sibling_texts.append(curr.strip())
                    curr = curr.next_sibling
                
                update_html = "".join(sibling_htmls)
                update_text = " ".join(sibling_texts).strip()
                
                sub_id = f"{entry_id}#{update_type.lower().replace(' ', '_')}_{i}"
                
                parsed_updates.append({
                    'id': sub_id,
                    'date': date_str,
                    'updated': updated_str,
                    'link': link,
                    'type': update_type,
                    'html': update_html,
                    'text': update_text
                })
                
    return parsed_updates

def get_release_notes(force_refresh=False):
    """
    Fetches release notes with caching logic.
    """
    now = time.time()
    if not force_refresh and _cache["data"] is not None and (now - _cache["last_updated"] < CACHE_DURATION):
        return _cache["data"], False
        
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        updates = parse_release_notes(response.content)
        _cache["data"] = updates
        _cache["last_updated"] = now
        return updates, True
    except Exception as e:
        # If fetch fails but we have cached data, return the cache as fallback
        if _cache["data"] is not None:
            return _cache["data"], False
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def api_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        updates, was_fetched = get_release_notes(force_refresh=force_refresh)
        return jsonify({
            'success': True,
            'updates': updates,
            'cached': not was_fetched,
            'last_updated': time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(_cache["last_updated"]))
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)
