// ==========================================================================
// JS APP LOGIC - BIGQUERY RELEASE NOTES MONITOR
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
    // State
    let updates = [];
    let selectedUpdate = null;
    let currentFilterType = 'all';
    let searchTerm = '';
    let sortOrder = 'newest';

    // DOM Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshIcon = document.getElementById('refresh-icon');
    const lastUpdatedText = document.getElementById('last-updated-text');
    const statusDot = document.querySelector('.status-dot');
    
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');
    const typeFilters = document.getElementById('type-filters');
    const resultsCount = document.getElementById('results-count');
    const sortSelect = document.getElementById('sort-select');
    const exportCsvBtn = document.getElementById('export-csv-btn');
    
    const updatesFeed = document.getElementById('updates-feed');
    const feedLoading = document.getElementById('feed-loading');
    const feedEmpty = document.getElementById('feed-empty');
    
    const composerSidebar = document.getElementById('composer-sidebar');
    const closeSidebarBtn = document.getElementById('close-sidebar-btn');
    const composerContentEmpty = document.getElementById('composer-content-empty');
    const composerContentActive = document.getElementById('composer-content-active');
    
    const composerTypeBadge = document.getElementById('composer-type-badge');
    const composerDate = document.getElementById('composer-date');
    const composerUpdatePreview = document.getElementById('composer-update-preview');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const suggestBtn = document.getElementById('suggest-btn');
    const charCountEl = document.getElementById('char-count');
    const charProgressCircle = document.getElementById('char-progress');
    const charWarning = document.getElementById('char-warning');
    const tweetBtn = document.getElementById('tweet-btn');
    const directLinkBtn = document.getElementById('direct-link-btn');
    const toastContainer = document.getElementById('toast-container');

    // Progress Ring Circumference (r=10, 2*pi*r = 62.83)
    const CIRCUMFERENCE = 62.83;
    charProgressCircle.style.strokeDasharray = `${CIRCUMFERENCE} ${CIRCUMFERENCE}`;

    // Initialize Lucide Icons
    lucide.createIcons();

    // 1. Fetch Release Notes from API
    async function fetchReleaseNotes(forceRefresh = false) {
        try {
            // Set loading state
            statusDot.className = 'status-dot loading';
            lastUpdatedText.textContent = 'Updating...';
            refreshIcon.classList.add('spinning');
            refreshBtn.disabled = true;
            
            if (forceRefresh) {
                showToast('Fetching latest notes...', 'success');
            }

            const response = await fetch(`/api/releases?refresh=${forceRefresh}`);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.success) {
                updates = data.updates;
                
                // Update status info
                statusDot.className = 'status-dot';
                lastUpdatedText.textContent = `Last updated: ${data.last_updated}`;
                
                if (forceRefresh) {
                    showToast('Release notes updated successfully!', 'success');
                }
                
                renderFeed();
            } else {
                throw new Error(data.error || 'Failed to load updates');
            }
        } catch (error) {
            console.error('Fetch Error:', error);
            statusDot.className = 'status-dot error';
            lastUpdatedText.textContent = 'Failed to fetch updates';
            showToast(`Error: ${error.message}`, 'error');
            
            // Hide loading if list is empty
            feedLoading.style.display = 'none';
            if (updates.length === 0) {
                feedEmpty.style.display = 'flex';
            }
        } finally {
            refreshIcon.classList.remove('spinning');
            refreshBtn.disabled = false;
        }
    }

    // Helper to get current filtered and sorted updates list
    function getFilteredAndSortedUpdates() {
        let filtered = updates.filter(update => {
            const matchesType = currentFilterType === 'all' || 
                update.type.toLowerCase() === currentFilterType.toLowerCase();
            
            const searchLower = searchTerm.toLowerCase();
            const matchesSearch = searchTerm === '' || 
                update.type.toLowerCase().includes(searchLower) ||
                update.date.toLowerCase().includes(searchLower) ||
                update.text.toLowerCase().includes(searchLower);
                
            return matchesType && matchesSearch;
        });

        filtered.sort((a, b) => {
            const dateA = new Date(a.updated || a.date);
            const dateB = new Date(b.updated || b.date);
            return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
        });

        return filtered;
    }

    // 2. Render Feed Items based on filters and sorting
    function renderFeed() {
        feedLoading.style.display = 'none';
        
        // Clear previous cards (keeping loading and empty elements)
        const cards = updatesFeed.querySelectorAll('.update-card');
        cards.forEach(card => card.remove());

        let filtered = getFilteredAndSortedUpdates();

        // Show/hide empty state
        if (filtered.length === 0) {
            feedEmpty.style.display = 'flex';
            resultsCount.textContent = 'Showing 0 updates';
            return;
        }
        
        feedEmpty.style.display = 'none';
        resultsCount.textContent = `Showing ${filtered.length} update${filtered.length > 1 ? 's' : ''}`;

        // Create cards
        filtered.forEach(update => {
            const card = document.createElement('div');
            card.className = `update-card ${selectedUpdate && selectedUpdate.id === update.id ? 'selected' : ''}`;
            card.dataset.id = update.id;
            
            const badgeClass = update.type.toLowerCase();
            
            card.innerHTML = `
                <div class="card-header">
                    <div class="card-meta">
                        <span class="badge ${badgeClass}">${update.type}</span>
                        <span class="card-date">${update.date}</span>
                    </div>
                    <div class="card-quick-actions">
                        <button class="card-action-btn copy-action" title="Copy to Clipboard">
                            <i data-lucide="copy"></i>
                        </button>
                        <button class="card-action-btn tweet-action" title="Quick Tweet">
                            <i data-lucide="twitter"></i>
                        </button>
                    </div>
                </div>
                <div class="card-content">
                    ${update.html}
                </div>
            `;
            
            // Attach event listener to select card
            card.addEventListener('click', (e) => {
                // If clicked on a link inside the card content, do standard navigation
                if (e.target.tagName === 'A' || e.target.closest('a')) {
                    return;
                }
                
                // If clicked on copy button
                if (e.target.closest('.copy-action')) {
                    e.stopPropagation();
                    navigator.clipboard.writeText(update.text).then(() => {
                        showToast('Copied update text to clipboard!', 'success');
                        
                        // Temporarily change icon to a checkmark
                        const copyIcon = card.querySelector('.copy-action i');
                        if (copyIcon) {
                            copyIcon.setAttribute('data-lucide', 'check');
                            lucide.createIcons();
                            
                            setTimeout(() => {
                                copyIcon.setAttribute('data-lucide', 'copy');
                                lucide.createIcons();
                            }, 1500);
                        }
                    }).catch(err => {
                        console.error('Copy failed:', err);
                        showToast('Failed to copy to clipboard', 'error');
                    });
                    return;
                }
                
                // If clicked on quick-tweet button
                if (e.target.closest('.tweet-action')) {
                    e.stopPropagation();
                    selectUpdate(update);
                    openTwitterComposer();
                    return;
                }
                
                selectUpdate(update);
            });
            
            updatesFeed.appendChild(card);
        });

        // Re-run Lucide icons mapping for new DOM elements
        lucide.createIcons();
    }

    // 3. Selection and Composer Management
    function selectUpdate(update) {
        selectedUpdate = update;
        
        // Highlight active card
        const cards = updatesFeed.querySelectorAll('.update-card');
        cards.forEach(card => {
            if (card.dataset.id === update.id) {
                card.classList.add('selected');
            } else {
                card.classList.remove('selected');
            }
        });
        
        // Show composer controls
        composerContentEmpty.style.display = 'none';
        composerContentActive.style.display = 'flex';
        
        // Populate preview details
        composerTypeBadge.textContent = update.type;
        composerTypeBadge.className = `badge ${update.type.toLowerCase()}`;
        composerDate.textContent = update.date;
        composerUpdatePreview.innerHTML = update.html;
        
        // Set up original release note link
        directLinkBtn.href = update.link || 'https://cloud.google.com/bigquery/docs/release-notes';

        // Auto-generate tweet suggestion
        generateSuggestedTweet(update);
        
        // Open sidebar on mobile screens
        if (window.innerWidth <= 1024) {
            composerSidebar.classList.add('open');
        }
    }

    // 4. Auto-Compose Twitter Text
    function generateSuggestedTweet(update) {
        // Build parts of the tweet
        let emoji = '🚀';
        if (update.type.toLowerCase() === 'deprecation') emoji = '⚠️';
        if (update.type.toLowerCase() === 'announcement') emoji = '📢';
        if (update.type.toLowerCase() === 'changed' || update.type.toLowerCase() === 'notice') emoji = '⚙️';
        
        const header = `${emoji} BigQuery ${update.type} (${update.date}): `;
        const linkStr = `\n\nLink: ${update.link || 'https://cloud.google.com/bigquery/docs/release-notes'}`;
        const tags = `\n#BigQuery #GoogleCloud #DataEngineering`;
        
        const fixedLength = header.length + linkStr.length + tags.length;
        const maxTextBodyLength = 280 - fixedLength - 4; // leave room for "..."
        
        // Clean text (remove extra line breaks, double spaces)
        let bodyText = update.text
            .replace(/\s+/g, ' ')
            .replace(/CREATE TABLE|ALTER TABLE|generally available/g, match => `\`${match}\``) // Keep code quotes if user likes them
            .trim();
        
        if (bodyText.length > maxTextBodyLength) {
            // Truncate to word boundary
            let truncated = bodyText.substring(0, maxTextBodyLength);
            const lastSpace = truncated.lastIndexOf(' ');
            if (lastSpace > 0) {
                truncated = truncated.substring(0, lastSpace);
            }
            bodyText = truncated + '...';
        }
        
        const fullTweet = `${header}${bodyText}${linkStr}${tags}`;
        tweetTextarea.value = fullTweet;
        
        updateCharCount();
    }

    // 5. Update character count progress ring
    function updateCharCount() {
        const text = tweetTextarea.value;
        const length = text.length;
        
        charCountEl.textContent = `${length}/280`;
        
        // Calculate progress percentage (up to 280)
        const pct = Math.min(length / 280, 1);
        const offset = CIRCUMFERENCE - (pct * CIRCUMFERENCE);
        charProgressCircle.style.strokeDashoffset = offset;
        
        // Visual warning states
        if (length > 280) {
            charProgressCircle.style.stroke = '#ef4444'; // Red
            charCountEl.style.color = '#ef4444';
            charWarning.style.display = 'block';
            tweetBtn.disabled = true;
        } else {
            charProgressCircle.style.stroke = '#1d9bf0'; // Twitter Blue
            charCountEl.style.color = 'var(--text-secondary)';
            charWarning.style.display = 'none';
            tweetBtn.disabled = false;
        }
    }

    // 6. Open Web Intent
    function openTwitterComposer() {
        const text = tweetTextarea.value;
        const encodedText = encodeURIComponent(text);
        const url = `https://twitter.com/intent/tweet?text=${encodedText}`;
        window.open(url, '_blank', 'width=600,height=400,resizable=yes');
    }

    // Toast Notifications helper
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let iconName = 'check-circle';
        if (type === 'error') iconName = 'alert-triangle';
        
        toast.innerHTML = `
            <i data-lucide="${iconName}"></i>
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        lucide.createIcons();
        
        // Auto remove after 4 seconds
        setTimeout(() => {
            toast.style.animation = 'slideIn 0.25s reverse ease-in';
            toast.style.opacity = '0';
            setTimeout(() => {
                toast.remove();
            }, 250);
        }, 4000);
    }

    // 6. Export currently filtered and sorted updates to CSV
    function exportToCSV() {
        const currentFiltered = getFilteredAndSortedUpdates();
        if (currentFiltered.length === 0) {
            showToast('No updates to export!', 'error');
            return;
        }

        const headers = ['Date', 'Type', 'Link', 'Description'];
        const rows = currentFiltered.map(u => [
            `"${u.date.replace(/"/g, '""')}"`,
            `"${u.type.replace(/"/g, '""')}"`,
            `"${u.link.replace(/"/g, '""')}"`,
            `"${u.text.replace(/"/g, '""')}"`
        ]);

        const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        
        // Create Blob and download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `bigquery_releases_export_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        showToast(`Exported ${currentFiltered.length} updates to CSV!`, 'success');
    }

    // 7. Event Listeners setup
    
    // Export CSV button
    if (exportCsvBtn) {
        exportCsvBtn.addEventListener('click', exportToCSV);
    }

    // Refresh button
    refreshBtn.addEventListener('click', () => {
        fetchReleaseNotes(true);
    });

    // Search filter input
    searchInput.addEventListener('input', () => {
        searchTerm = searchInput.value;
        clearSearchBtn.style.display = searchTerm ? 'block' : 'none';
        renderFeed();
    });

    // Clear search
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchTerm = '';
        clearSearchBtn.style.display = 'none';
        renderFeed();
    });

    // Filter Chips
    typeFilters.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        
        // Toggle active chip
        typeFilters.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        
        currentFilterType = chip.dataset.type;
        renderFeed();
    });

    // Sort order dropdown
    sortSelect.addEventListener('change', () => {
        sortOrder = sortSelect.value;
        renderFeed();
    });

    // Textarea changes
    tweetTextarea.addEventListener('input', updateCharCount);

    // Suggest Button
    suggestBtn.addEventListener('click', () => {
        if (selectedUpdate) {
            generateSuggestedTweet(selectedUpdate);
            showToast('Re-generated default template!', 'success');
        }
    });

    // Post/Tweet action
    tweetBtn.addEventListener('click', openTwitterComposer);

    // Sidebar closing (for smaller screens)
    closeSidebarBtn.addEventListener('click', () => {
        composerSidebar.classList.remove('open');
    });

    // Fetch initial notes
    fetchReleaseNotes(false);
});
