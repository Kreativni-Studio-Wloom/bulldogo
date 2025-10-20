// Instagram-like Chat System - Real-time messaging
console.log('🚀 Chat.js loaded');

// Global variables
let currentUserId = null;
let currentConversationId = null;
let conversations = [];
let messages = [];
let currentChatUser = null;
let currentChatUserAds = [];
let currentPinnedAd = null;
let messageUnsubscribe = null;

// Initialize chat when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Chat DOMContentLoaded');
    
    // Wait for Firebase to be available
    const checkFirebase = setInterval(() => {
        if (window.firebaseAuth && window.firebaseDb) {
            console.log('✅ Firebase available, initializing chat');
            initChat();
            clearInterval(checkFirebase);
        } else {
            console.log('⏳ Waiting for Firebase...');
        }
    }, 100);
});

// Initialize chat system
async function initChat() {
    console.log('🚀 Initializing Instagram-like chat system');
    
    try {
        // Import Firebase functions
        const { onAuthStateChanged } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js');
        
        // Listen for auth state changes
        onAuthStateChanged(window.firebaseAuth, (user) => {
            console.log('🔐 Auth state changed:', user ? 'Logged in' : 'Logged out');
            
            if (user) {
                currentUserId = user.uid;
                console.log('✅ User logged in:', currentUserId);
                loadConversations();
                setupEventListeners();
                showChatInterface();
            } else {
                console.log('❌ User not logged in');
                showLoginPrompt();
            }
        });
        
    } catch (error) {
        console.error('❌ Error initializing chat:', error);
        showMessage('Chyba při inicializaci chatu: ' + error.message, 'error');
    }
}

// Show login prompt when not logged in
function showLoginPrompt() {
    console.log('🔐 Showing login prompt');
    
    const chatMain = document.getElementById('chatMain');
    if (chatMain) {
        chatMain.innerHTML = `
            <div class="login-prompt">
                <div class="login-prompt-content">
                    <i class="fas fa-lock login-icon"></i>
                    <h2>Přihlášení vyžadováno</h2>
                    <p>Pro použití chatu se musíte přihlásit.</p>
                    <div class="login-actions">
                        <button class="btn btn-primary" onclick="showAuthModal('login')">
                            <i class="fas fa-sign-in-alt"></i>
                            Přihlásit se
                        </button>
                        <button class="btn btn-secondary" onclick="showAuthModal('register')">
                            <i class="fas fa-user-plus"></i>
                            Registrovat se
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
}

// Show chat interface when logged in
function showChatInterface() {
    console.log('💬 Showing chat interface');
    
    const chatMain = document.getElementById('chatMain');
    if (chatMain) {
        chatMain.innerHTML = `
            <!-- Welcome Screen -->
            <div class="chat-welcome" id="chatWelcome">
                <div class="welcome-content">
                    <i class="fas fa-comments"></i>
                    <h3>Vítejte v chatu</h3>
                    <p>Začněte konverzaci kontaktováním inzerentů na stránce služeb</p>
                    <a href="services.html" class="btn btn-primary">
                        <i class="fas fa-search"></i>
                        Prohlédnout služby
                    </a>
                </div>
            </div>

            <!-- Active Chat -->
            <div class="chat-active" id="chatActive" style="display: none;">
                <!-- Chat Header -->
                <div class="chat-header-active">
                    <button class="back-btn" onclick="closeActiveChat()">
                        <i class="fas fa-arrow-left"></i>
                        </button>
                    <div class="chat-user-info" onclick="showUserProfile()">
                        <div class="user-avatar">
                            <i class="fas fa-user"></i>
                    </div>
                        <div class="user-details">
                            <h4 id="activeChatUserName">Uživatel</h4>
                            <p id="activeChatUserStatus">Online</p>
                    </div>
                </div>
                    <div class="chat-actions">
                        <button class="action-btn" onclick="showUserProfile()">
                            <i class="fas fa-user"></i>
                        </button>
                        <button class="action-btn">
                            <i class="fas fa-phone"></i>
                        </button>
                        <button class="action-btn">
                            <i class="fas fa-video"></i>
                        </button>
                        </div>
                    </div>

                <!-- Pinned Ad -->
                <div class="pinned-ad" id="pinnedAd" style="display: none;">
                    <!-- Pinned inzerát se načte dynamicky -->
                </div>

                <!-- Messages Container -->
                <div class="messages-container" id="messagesContainer">
                    <!-- Zprávy se načtou dynamicky -->
                </div>

                <!-- Message Input -->
                <div class="message-input-container">
                    <div class="message-input-wrapper">
                        <button class="attachment-btn">
                            <i class="fas fa-paperclip"></i>
                        </button>
                        <input type="text" id="messageInput" placeholder="Napište zprávu..." class="message-input">
                        <button class="send-btn" id="sendButton">
                                <i class="fas fa-paper-plane"></i>
                            </button>
                    </div>
                </div>
            </div>
        `;
        
        // Setup event listeners for the new interface
        setupEventListeners();
    }
}

// Setup event listeners
function setupEventListeners() {
    console.log('🔧 Setting up event listeners');
    
    // Message input enter key
    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
        messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                sendMessage();
            }
        });
    }
    
    // Send button
    const sendButton = document.getElementById('sendButton');
    if (sendButton) {
        sendButton.addEventListener('click', sendMessage);
    }
    
    // Chat search
    const chatSearch = document.getElementById('chatSearch');
    if (chatSearch) {
        chatSearch.addEventListener('input', filterConversations);
    }
}

// Load conversations from Firebase
async function loadConversations() {
    try {
        console.log('📋 Loading conversations for user:', currentUserId);
        
        if (!window.firebaseDb) {
            throw new Error('Firebase DB not available');
        }
        
        const { getDocs, collection, query, where, orderBy } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
        
        // Get conversations where user is participant
        const conversationsRef = collection(window.firebaseDb, 'conversations');
        const q = query(
            conversationsRef,
            where('participants', 'array-contains', currentUserId)
        );
        
        const querySnapshot = await getDocs(q);
        console.log('📊 Found conversations:', querySnapshot.size);
        
        conversations = [];
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            conversations.push({
                id: doc.id,
                ...data,
                updatedAt: data.updatedAt?.toDate?.() || data.updatedAt
            });
        });
        
        // Sort conversations by updatedAt on client side
        conversations.sort((a, b) => {
            const aTime = a.updatedAt?.getTime?.() || 0;
            const bTime = b.updatedAt?.getTime?.() || 0;
            return bTime - aTime; // Descending order (newest first)
        });
        
        console.log('✅ Conversations loaded:', conversations.length);
        displayConversations();
        
        // Check URL parameters for auto-opening conversation
            checkUrlParams();
        
    } catch (error) {
        console.error('❌ Error loading conversations:', error);
        showMessage('Nepodařilo se načíst konverzace: ' + error.message, 'error');
    }
}

// Display conversations in sidebar
function displayConversations() {
    console.log('📋 Displaying conversations:', conversations.length);
    
    const conversationsList = document.getElementById('conversationsList');
    if (!conversationsList) {
        console.error('❌ Conversations list container not found');
        return;
    }
    
    if (conversations.length === 0) {
        conversationsList.innerHTML = `
            <div class="no-conversations">
                <i class="fas fa-comments"></i>
                <p>Zatím nemáte žádné konverzace</p>
                <p>Začněte kontaktováním inzerentů na stránce služeb</p>
            </div>
        `;
        return;
    }
    
    conversationsList.innerHTML = conversations.map(conv => {
        const otherParticipant = conv.participants.find(p => p !== currentUserId);
        const unreadCount = conv.unread?.[currentUserId] || 0;
        
        return `
            <div class="conversation-item ${conv.id === currentConversationId ? 'active' : ''}" 
                 onclick="openConversation('${conv.id}')">
                <div class="conversation-avatar">
                    <i class="fas fa-user-circle"></i>
                </div>
                <div class="conversation-content">
                    <div class="conversation-header">
                        <h4 class="conversation-title">${conv.listingTitle || 'Konverzace'}</h4>
                        <span class="conversation-time">${formatTime(conv.updatedAt)}</span>
                    </div>
                    <div class="conversation-preview">
                        <p class="last-message">${conv.lastMessage?.text || 'Žádné zprávy'}</p>
                        ${unreadCount > 0 ? `<span class="unread-badge">${unreadCount}</span>` : ''}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Open conversation
async function openConversation(conversationId) {
    console.log('🔓 Opening conversation:', conversationId);
    
    const conversation = conversations.find(c => c.id === conversationId);
    if (!conversation) {
        console.error('❌ Conversation not found');
        showMessage('Konverzace nenalezena', 'error');
        return;
    }
    
    currentConversationId = conversationId;
    
    // Update UI
    document.querySelectorAll('.conversation-item').forEach(item => {
        item.classList.remove('active');
    });
    document.querySelector(`[onclick="openConversation('${conversationId}')"]`)?.classList.add('active');
    
    // Show active chat
    const chatWelcome = document.getElementById('chatWelcome');
    const chatActive = document.getElementById('chatActive');
    
    if (chatWelcome && chatActive) {
        chatWelcome.style.display = 'none';
        chatActive.style.display = 'flex';
    }
    
    // Load messages
    await loadMessages(conversationId);
    
    // Mark as read
    await markAsRead(conversationId);
    
    // Load user info
    const otherParticipant = conversation.participants.find(p => p !== currentUserId);
    if (otherParticipant) {
        await loadUserInfo(otherParticipant);
    }
    
    // Load pinned ad
    setTimeout(async () => {
        await loadPinnedAd();
    }, 200);
    
    console.log('✅ Conversation opened');
}

// Load messages for conversation
async function loadMessages(conversationId) {
    try {
        console.log('📨 Loading messages for conversation:', conversationId);
        
        const { getDocs, collection, query, orderBy, limit } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
        
        const messagesRef = collection(window.firebaseDb, 'conversations', conversationId, 'messages');
        const q = query(messagesRef, orderBy('createdAt', 'asc'), limit(100));
        
        const querySnapshot = await getDocs(q);
        console.log('📊 Found messages:', querySnapshot.size);
        
        messages = [];
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            messages.push({
                id: doc.id,
                ...data,
                createdAt: data.createdAt?.toDate?.() || data.createdAt
            });
        });
        
        console.log('✅ Messages loaded:', messages.length);
        displayMessages();
        
        // Scroll to bottom
        setTimeout(() => {
            scrollToBottom();
        }, 200);
        
        // Setup real-time listener
        setupMessagesListener(conversationId);
        
    } catch (error) {
        console.error('❌ Error loading messages:', error);
        showMessage('Nepodařilo se načíst zprávy: ' + error.message, 'error');
    }
}

// Setup real-time listener for messages
function setupMessagesListener(conversationId) {
    console.log('🔄 Setting up real-time listener for messages:', conversationId);
    
    import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js').then(({ onSnapshot, collection, query, orderBy, limit }) => {
        const messagesRef = collection(window.firebaseDb, 'conversations', conversationId, 'messages');
        const q = query(messagesRef, orderBy('createdAt', 'asc'), limit(100));
        
        // Unsubscribe previous listener
        if (messageUnsubscribe) {
            messageUnsubscribe();
        }
        
        messageUnsubscribe = onSnapshot(q, (snapshot) => {
            console.log('📨 Real-time message update:', snapshot.size);
            
            messages = [];
            snapshot.forEach((doc) => {
                const data = doc.data();
                messages.push({
                    id: doc.id,
                    ...data,
                    createdAt: data.createdAt?.toDate?.() || data.createdAt
                });
            });
            
            displayMessages();
            
            // Scroll to bottom
            setTimeout(() => {
                scrollToBottom();
            }, 200);
        }, (error) => {
            console.error('❌ Error in real-time listener:', error);
        });
        
        console.log('✅ Real-time listener set up');
    }).catch(error => {
        console.error('❌ Error setting up real-time listener:', error);
    });
}

// Display messages in chat
function displayMessages() {
    console.log('🖼️ Displaying messages:', messages.length);
    
    const messagesContainer = document.getElementById('messagesContainer');
    if (!messagesContainer) {
        console.error('❌ Messages container not found');
        return;
    }
    
    if (messages.length === 0) {
        messagesContainer.innerHTML = '<div class="no-messages">Žádné zprávy<br><small>Napište první zprávu!</small></div>';
        return;
    }
    
    messagesContainer.innerHTML = messages.map(msg => {
        const isOwn = msg.senderUid === currentUserId;
        const time = formatTime(msg.createdAt);
        
        return `
            <div class="message ${isOwn ? 'own' : 'other'}">
                <div class="message-content">
                    ${msg.type === 'image' ? 
                        `<img src="${msg.imageURL}" alt="Obrázek" class="message-image">` : 
                        `<p>${msg.text}</p>`
                    }
                    <span class="message-time">${time}</span>
                </div>
            </div>
        `;
    }).join('');
}

// Send message
async function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const text = messageInput.value.trim();
    
    console.log('📤 Sending message:', { text, currentConversationId, currentUserId });
    
    if (!text || !currentConversationId) {
        console.log('⚠️ Missing text or conversation');
        return;
    }
    
    try {
        const { addDoc, collection, updateDoc, doc, serverTimestamp } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
        
        // Add message
        const messagesRef = collection(window.firebaseDb, 'conversations', currentConversationId, 'messages');
        const messageData = {
            senderUid: currentUserId,
            text: text,
            type: 'text',
            createdAt: serverTimestamp()
        };
        
        console.log('📝 Adding message:', messageData);
        const messageDoc = await addDoc(messagesRef, messageData);
        console.log('✅ Message added with ID:', messageDoc.id);
        
        // Update conversation
        const conversationRef = doc(window.firebaseDb, 'conversations', currentConversationId);
        const conversation = conversations.find(c => c.id === currentConversationId);
        
        if (!conversation) {
            console.error('❌ Conversation not found in local data');
            return;
        }
        
        const otherParticipant = conversation.participants.find(p => p !== currentUserId);
        
        await updateDoc(conversationRef, {
            lastMessage: {
                text: text,
                senderUid: currentUserId,
                type: 'text',
                at: serverTimestamp()
            },
            updatedAt: serverTimestamp(),
            [`unread.${otherParticipant}`]: (conversation.unread?.[otherParticipant] || 0) + 1
        });
        
        console.log('✅ Conversation updated');
        
        // Clear input
        messageInput.value = '';
        
        console.log('✅ Message sent successfully!');
        
    } catch (error) {
        console.error('❌ Error sending message:', error);
        showMessage('Nepodařilo se odeslat zprávu', 'error');
    }
}

// Close active chat
function closeActiveChat() {
    console.log('🔒 Closing active chat');
    
    const chatWelcome = document.getElementById('chatWelcome');
    const chatActive = document.getElementById('chatActive');
    
    if (chatWelcome && chatActive) {
        chatActive.style.display = 'none';
        chatWelcome.style.display = 'flex';
    }
    
    // Clear current conversation
    currentConversationId = null;
    
    // Clear messages
    const messagesContainer = document.getElementById('messagesContainer');
    if (messagesContainer) {
        messagesContainer.innerHTML = '';
    }
    
    // Unsubscribe from messages
    if (messageUnsubscribe) {
        messageUnsubscribe();
        messageUnsubscribe = null;
}

    console.log('✅ Active chat closed');
}

// Mark conversation as read
async function markAsRead(conversationId) {
    try {
        console.log('✅ Marking conversation as read:', conversationId);
        
        const { updateDoc, doc } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
        
        const conversationRef = doc(window.firebaseDb, 'conversations', conversationId);
        await updateDoc(conversationRef, {
            [`unread.${currentUserId}`]: 0
        });
        
        console.log('✅ Conversation marked as read');
        
        // Update local data
        const conversation = conversations.find(c => c.id === conversationId);
        if (conversation) {
            conversation.unread = conversation.unread || {};
            conversation.unread[currentUserId] = 0;
        }
        
    } catch (error) {
        console.error('❌ Error marking as read:', error);
    }
}

// Load user info
async function loadUserInfo(userId) {
    try {
        console.log('👤 Loading user info:', userId);
        
        const { getDoc, doc } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
        
        const userRef = doc(window.firebaseDb, 'users', userId, 'profile', 'profile');
        const userSnap = await getDoc(userRef);
        
        if (userSnap.exists()) {
            const userData = userSnap.data();
            console.log('📄 User found:', userData);
            
            currentChatUser = {
                uid: userId,
                ...userData
            };
            
            updateChatHeader(currentChatUser);
        } else {
            console.log('⚠️ User not found, using basic info');
            
            currentChatUser = {
                uid: userId,
                name: 'Uživatel',
                email: 'N/A',
                displayName: 'Uživatel'
            };
            
            updateChatHeader(currentChatUser);
        }
        
    } catch (error) {
        console.error('❌ Error loading user info:', error);
        
        currentChatUser = {
            uid: userId,
            name: 'Uživatel',
            email: 'N/A',
            displayName: 'Uživatel'
        };
        
        updateChatHeader(currentChatUser);
    }
}

// Update chat header with user info
function updateChatHeader(user) {
    console.log('🔄 Updating chat header with user info:', user);
    
    const userName = document.getElementById('activeChatUserName');
    const userStatus = document.getElementById('activeChatUserStatus');
    
    if (userName) {
        userName.textContent = user.name || user.displayName || 'Uživatel';
    }
    
    if (userStatus) {
        userStatus.textContent = 'Online';
    }
    
    console.log('✅ Chat header updated');
}

// Load pinned ad
async function loadPinnedAd() {
    try {
        console.log('📌 Loading pinned ad for conversation:', currentConversationId);
        
        if (!currentConversationId) {
            displayPinnedAd(null);
            return;
        }
        
        const { getDoc, doc } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
        
        const conversationRef = doc(window.firebaseDb, 'conversations', currentConversationId);
        const conversationSnap = await getDoc(conversationRef);
        
        if (conversationSnap.exists()) {
            const conversationData = conversationSnap.data();
            
            if (conversationData.listingId) {
                const otherParticipant = conversationData.participants.find(p => p !== currentUserId);
                
                if (otherParticipant) {
                    const serviceRef = doc(window.firebaseDb, 'users', otherParticipant, 'inzeraty', conversationData.listingId);
                    const serviceSnap = await getDoc(serviceRef);
                    
                    if (serviceSnap.exists()) {
                        const serviceData = serviceSnap.data();
                        
                        currentPinnedAd = {
                            id: conversationData.listingId,
                            ...serviceData
                        };
                        
                        displayPinnedAd(currentPinnedAd);
    } else {
                        displayPinnedAd(null);
                    }
    } else {
                    displayPinnedAd(null);
                }
    } else {
                displayPinnedAd(null);
            }
    } else {
            displayPinnedAd(null);
        }
        
    } catch (error) {
        console.error('❌ Error loading pinned ad:', error);
        displayPinnedAd(null);
    }
}

// Display pinned ad
function displayPinnedAd(ad) {
    console.log('🖼️ Displaying pinned ad:', ad);
    
    const pinnedAdContainer = document.getElementById('pinnedAd');
    if (!pinnedAdContainer) {
        console.error('❌ Pinned ad container not found');
        return;
    }
    
    if (!ad) {
        pinnedAdContainer.style.display = 'none';
        return;
    }
    
    const categoryIcon = getCategoryIcon(ad.category);
    
    pinnedAdContainer.innerHTML = `
        <div class="pinned-ad-content" onclick="showPinnedAdDetails('${ad.id}')">
            <div class="pinned-ad-icon">
                <i class="${categoryIcon}"></i>
            </div>
            <div class="pinned-ad-info">
                <h4 class="pinned-ad-title">${ad.title}</h4>
                <p class="pinned-ad-price">${ad.price}</p>
            </div>
            <button class="pinned-ad-close" onclick="event.stopPropagation(); closePinnedAd()">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    pinnedAdContainer.style.display = 'block';
    console.log('✅ Pinned ad displayed');
}

// Close pinned ad
function closePinnedAd() {
    console.log('🔒 Closing pinned ad');
    
    const pinnedAdContainer = document.getElementById('pinnedAd');
    if (pinnedAdContainer) {
        pinnedAdContainer.style.display = 'none';
    }
}

// Show pinned ad details
function showPinnedAdDetails(adId) {
    console.log('🔍 Showing pinned ad details:', adId);
    
    if (!currentPinnedAd) {
        console.error('❌ No pinned ad loaded');
            return;
        }
        
    // Create modal with ad details
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-content service-details-modal">
            <div class="modal-header">
                <h2>${currentPinnedAd.title}</h2>
                <span class="close" onclick="this.closest('.modal').remove()">&times;</span>
            </div>
            <div class="service-details-content">
                <div class="service-detail-section">
                    <h3>Popis služby</h3>
                    <p>${currentPinnedAd.description}</p>
                </div>
                <div class="service-detail-section">
                    <h3>Detaily</h3>
                    <div class="service-details-grid">
                        <div class="detail-item">
                            <i class="fas fa-map-marker-alt"></i>
                            <span><strong>Lokalita:</strong> ${currentPinnedAd.location}</span>
                        </div>
                        <div class="detail-item">
                            <i class="fas fa-tag"></i>
                            <span><strong>Cena:</strong> ${currentPinnedAd.price}</span>
                        </div>
                        <div class="detail-item">
                            <i class="fas fa-tags"></i>
                            <span><strong>Kategorie:</strong> ${getCategoryName(currentPinnedAd.category)}</span>
                        </div>
                    </div>
                </div>
                <div class="service-actions">
                    <button class="btn btn-primary" onclick="this.closest('.modal').remove(); showUserProfile();">
                        <i class="fas fa-user"></i> Zobrazit profil
                    </button>
                    <button class="btn btn-outline" onclick="this.closest('.modal').remove()">
                        Zavřít
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    console.log('✅ Pinned ad details modal shown');
}

// Show user profile
function showUserProfile() {
    console.log('👤 Showing user profile');
    
    if (!currentChatUser) {
        console.error('❌ No user loaded for profile');
        showMessage('Žádný uživatel není vybrán', 'error');
        return;
    }
    
    // Fill profile modal
    fillUserProfile(currentChatUser);
    
    // Load user ads
    loadUserAds(currentChatUser.uid);
    
    // Load pinned ad for profile
    loadPinnedAdForProfile();
    
    // Show modal
    const modal = document.getElementById('userProfileModal');
    if (modal) {
        modal.style.display = 'block';
        console.log('✅ User profile modal shown');
    }
}

// Close user profile
function closeUserProfile() {
    console.log('🔒 Closing user profile');
    
    const modal = document.getElementById('userProfileModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Fill user profile with data
function fillUserProfile(user) {
    console.log('📝 Filling user profile:', user);
    
    const userName = document.getElementById('profileUserName');
    const userEmail = document.getElementById('profileUserEmail');
    const userStatus = document.getElementById('profileUserStatus');
    const userBio = document.getElementById('profileUserBio');
    
    if (userName) userName.textContent = user.name || user.displayName || 'Uživatel';
    if (userEmail) userEmail.textContent = user.email || 'N/A';
    if (userStatus) userStatus.textContent = 'Online';
    if (userBio) userBio.textContent = user.bio || 'Žádné informace o uživateli.';
    
    // Stats
    const adsCount = document.getElementById('profileAdsCount');
    const rating = document.getElementById('profileRating');
    const joined = document.getElementById('profileJoined');
    
    if (adsCount) adsCount.textContent = currentChatUserAds.length;
    if (rating) rating.textContent = user.rating || '5.0';
    if (joined) joined.textContent = user.createdAt ? new Date(user.createdAt).getFullYear() : '2024';
    
    console.log('✅ User profile filled');
    }
    
// Load user ads
async function loadUserAds(userId) {
    try {
        console.log('📋 Loading user ads:', userId);
        
        const { getDocs, collection, query, where } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
        
        const adsRef = collection(window.firebaseDb, 'users', userId, 'inzeraty');
        const q = query(adsRef, where('status', '==', 'active'));
        
        const querySnapshot = await getDocs(q);
        console.log('📊 Found user ads:', querySnapshot.size);
        
        currentChatUserAds = [];
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            currentChatUserAds.push({
                id: doc.id,
                ...data
            });
        });
        
        console.log('✅ User ads loaded:', currentChatUserAds.length);
        displayUserAds();
        
    } catch (error) {
        console.error('❌ Error loading user ads:', error);
    }
}

// Display user ads
function displayUserAds() {
    console.log('🖼️ Displaying user ads:', currentChatUserAds.length);
    
    const adsList = document.getElementById('userAdsList');
    if (!adsList) {
        console.error('❌ User ads list container not found');
        return;
    }
    
    if (currentChatUserAds.length === 0) {
        adsList.innerHTML = '<div class="no-ads">Uživatel nemá žádné aktivní inzeráty</div>';
        return;
    }
    
    const html = currentChatUserAds.map(ad => {
        return `
            <div class="user-ad-item" onclick="viewAd('${ad.id}')">
                <h5>${ad.title}</h5>
                <p>${ad.description}</p>
                <div class="user-ad-price">${ad.price} Kč</div>
            </div>
        `;
    }).join('');
    
    adsList.innerHTML = html;
    console.log('✅ User ads displayed');
}

// Load pinned ad for profile
async function loadPinnedAdForProfile() {
    try {
        console.log('📌 Loading pinned ad for profile');
        
        if (!currentPinnedAd) {
            displayPinnedAdForProfile(null);
            return;
        }
        
        displayPinnedAdForProfile(currentPinnedAd);
        
    } catch (error) {
        console.error('❌ Error loading pinned ad for profile:', error);
        displayPinnedAdForProfile(null);
    }
}

// Display pinned ad for profile
function displayPinnedAdForProfile(ad) {
    console.log('🖼️ Displaying pinned ad for profile:', ad);
    
    const pinnedAdContainer = document.getElementById('pinnedAdProfile');
    if (!pinnedAdContainer) {
        console.error('❌ Pinned ad profile container not found');
        return;
    }
    
    if (!ad) {
        pinnedAdContainer.innerHTML = `
            <div class="no-pinned-ad">
                <i class="fas fa-info-circle"></i>
                <p>Původní inzerát není dostupný</p>
            </div>
        `;
        return;
    }
    
    const categoryIcon = getCategoryIcon(ad.category);
    
    pinnedAdContainer.innerHTML = `
        <div class="pinned-ad-content">
            <div class="pinned-ad-header">
                <div class="pinned-ad-icon">
                    <i class="${categoryIcon}"></i>
                </div>
                <h3 class="pinned-ad-title">${ad.title}</h3>
                <div class="pinned-ad-price">${ad.price}</div>
            </div>
            <p class="pinned-ad-description">${ad.description}</p>
            <div class="pinned-ad-meta">
                <span class="pinned-ad-category">${getCategoryName(ad.category)}</span>
                <span class="pinned-ad-location">
                    <i class="fas fa-map-marker-alt"></i>
                    ${ad.location}
                </span>
            </div>
        </div>
    `;
    
    console.log('✅ Pinned ad for profile displayed');
}

// View ad
function viewAd(adId) {
    console.log('👁️ Viewing ad:', adId);
    
    const ad = currentChatUserAds.find(a => a.id === adId);
    if (!ad) {
        console.error('❌ Ad not found');
        return;
    }
    
    showMessage(`Zobrazuji inzerát: ${ad.title}`, 'info');
    closeUserProfile();
}

// Start new message
function startNewMessage() {
    console.log('💬 Starting new message');
    showMessage('Pro kontaktování inzerentů jděte na stránku služeb', 'info');
    window.location.href = 'services.html';
}

// Filter conversations
function filterConversations() {
    const searchTerm = document.getElementById('chatSearch').value.toLowerCase();
    console.log('🔍 Filtering conversations:', searchTerm);
    
    const conversationItems = document.querySelectorAll('.conversation-item');
    conversationItems.forEach(item => {
        const title = item.querySelector('.conversation-title').textContent.toLowerCase();
        const lastMessage = item.querySelector('.last-message').textContent.toLowerCase();
        
        if (title.includes(searchTerm) || lastMessage.includes(searchTerm)) {
            item.style.display = 'flex';
        } else {
            item.style.display = 'none';
        }
    });
}

// Check URL parameters
function checkUrlParams() {
    console.log('🔗 Checking URL parameters');
    
    const urlParams = new URLSearchParams(window.location.search);
    const conversationId = urlParams.get('conversation');
    
    if (conversationId) {
        console.log('🔗 URL parameter conversation found:', conversationId);
        setTimeout(() => {
            openConversation(conversationId);
        }, 1000);
    }
}

// Helper functions
function formatTime(date) {
    if (!date) return 'právě teď';
    
    const now = new Date();
    let diff;
    
    if (date.toDate && typeof date.toDate === 'function') {
        diff = now - date.toDate();
    } else if (date instanceof Date) {
        diff = now - date;
    } else {
        return 'právě teď';
    }
    
    if (diff < 60000) return 'právě teď';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}min`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
    return date.toLocaleDateString('cs-CZ');
}

function scrollToBottom() {
    const messagesContainer = document.getElementById('messagesContainer');
    if (messagesContainer) {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
}

function getCategoryIcon(category) {
    const icons = {
        'home_craftsmen': 'fas fa-hammer',
        'auto_moto': 'fas fa-car',
        'garden_exterior': 'fas fa-leaf',
        'education_tutoring': 'fas fa-graduation-cap',
        'it_technology': 'fas fa-microchip',
        'health_personal_care': 'fas fa-heart',
        'gastronomy_catering': 'fas fa-utensils',
        'events_entertainment': 'fas fa-music',
        'personal_small_jobs': 'fas fa-hands-helping',
        'auto_moto_transport': 'fas fa-truck',
        'hobby_creative': 'fas fa-palette',
        'law_finance_admin': 'fas fa-balance-scale',
        'pets': 'fas fa-paw',
        'specialized_custom': 'fas fa-star'
    };
    return icons[category] || 'fas fa-tag';
}

function getCategoryName(category) {
    const names = {
        'home_craftsmen': 'Domácnost & Řemeslníci',
        'auto_moto': 'Auto & Moto',
        'garden_exterior': 'Zahrada & Exteriér',
        'education_tutoring': 'Vzdělávání & Doučování',
        'it_technology': 'IT & technologie',
        'health_personal_care': 'Zdraví a Osobní péče',
        'gastronomy_catering': 'Gastronomie & Catering',
        'events_entertainment': 'Události & Zábava',
        'personal_small_jobs': 'Osobní služby & drobné práce',
        'auto_moto_transport': 'Auto - moto doprava',
        'hobby_creative': 'Hobby & kreativní služby',
        'law_finance_admin': 'Právo & finance & administrativa',
        'pets': 'Domácí zvířata',
        'specialized_custom': 'Specializované služby / na přání'
    };
    return names[category] || 'Ostatní';
}

function showMessage(message, type = 'info') {
    console.log(`${type.toUpperCase()}: ${message}`);
    
    if (type === 'error') {
        const existingMessage = document.querySelector('.message');
        if (existingMessage) {
            existingMessage.remove();
        }
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `message message-${type}`;
        messageDiv.textContent = message;
        
        document.body.appendChild(messageDiv);
        
        setTimeout(() => {
            messageDiv.remove();
        }, 5000);
    }
}

// Auto-delete old conversations (30 days)
async function autoDeleteOldConversations() {
    try {
        console.log('🗑️ Checking for old conversations to delete...');
        
        if (!window.firebaseDb) {
            console.log('⚠️ Firebase DB not available for auto-delete');
            return;
        }
        
        const { getDocs, collection, query, where, deleteDoc, doc } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
        
        // Get all conversations
        const conversationsRef = collection(window.firebaseDb, 'conversations');
        const querySnapshot = await getDocs(conversationsRef);
        
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
        
        let deletedCount = 0;
        
        for (const docSnapshot of querySnapshot.docs) {
            const data = docSnapshot.data();
            const createdAt = data.createdAt?.toDate?.() || data.createdAt;
            
            if (createdAt && createdAt < thirtyDaysAgo) {
                console.log('🗑️ Deleting old conversation:', docSnapshot.id, 'Created:', createdAt);
                
                // Delete conversation document
                await deleteDoc(doc(window.firebaseDb, 'conversations', docSnapshot.id));
                
                // Delete all messages in this conversation
                const messagesRef = collection(window.firebaseDb, 'conversations', docSnapshot.id, 'messages');
                const messagesSnapshot = await getDocs(messagesRef);
                
                for (const messageDoc of messagesSnapshot.docs) {
                    await deleteDoc(doc(window.firebaseDb, 'conversations', docSnapshot.id, 'messages', messageDoc.id));
                }
                
                deletedCount++;
            }
        }
        
        if (deletedCount > 0) {
            console.log(`✅ Deleted ${deletedCount} old conversations`);
        } else {
            console.log('✅ No old conversations to delete');
        }
        
    } catch (error) {
        console.error('❌ Error auto-deleting old conversations:', error);
    }
}

// Start auto-delete check every hour
function startAutoDeleteCheck() {
    console.log('🕒 Starting auto-delete check for old conversations');
    
    // Run immediately
    autoDeleteOldConversations();
    
    // Then run every hour
    setInterval(autoDeleteOldConversations, 60 * 60 * 1000); // 1 hour
}

// Contact seller function (called from services.js)
async function contactSeller(listingId, sellerUid, listingTitle) {
    try {
        console.log('📞 Contacting seller:', { listingId, sellerUid, listingTitle });
        
        const currentUser = window.firebaseAuth?.currentUser;
        if (!currentUser) {
            showMessage('Pro kontaktování se prosím přihlaste', 'error');
        return;
    }
    
        if (currentUser.uid === sellerUid) {
            showMessage('Nemůžete kontaktovat sami sebe', 'error');
        return;
    }
    
        console.log('✅ Login check passed, creating/finding conversation...');
        
        // Create or find conversation
        const conversationId = await getOrCreateConversation(listingId, sellerUid, currentUser.uid);
        
        console.log('✅ Conversation ready:', conversationId);
        
        // Update conversation title if it's new
        const { updateDoc, doc } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
        await updateDoc(doc(window.firebaseDb, 'conversations', conversationId), {
            listingTitle: listingTitle
        });
        
        console.log('✅ Listing title updated');
        
        // Redirect to chat
        console.log('🔄 Redirecting to chat...');
        window.location.href = `chat.html?conversation=${conversationId}`;
        
        console.log('✅ Contact seller completed');
        
    } catch (error) {
        console.error('❌ Error contacting seller:', error);
        showMessage('Nepodařilo se kontaktovat inzerenta: ' + error.message, 'error');
    }
}

// Get or create conversation
async function getOrCreateConversation(listingId, sellerUid, buyerUid) {
    try {
        console.log('🔍 Looking for existing conversation:', { listingId, sellerUid, buyerUid });
        
        const { getDocs, collection, query, where, addDoc, doc, serverTimestamp } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
        
        // Find existing conversation
        const conversationsRef = collection(window.firebaseDb, 'conversations');
        const q = query(
            conversationsRef,
            where('participants', 'array-contains', buyerUid)
        );
        
        console.log('🔍 Querying existing conversations...');
        const querySnapshot = await getDocs(q);
        console.log('📊 Found conversations:', querySnapshot.size);
        
        for (const docSnapshot of querySnapshot.docs) {
            const data = docSnapshot.data();
            console.log('📄 Checking conversation:', docSnapshot.id, data);
            if (data.participants.includes(sellerUid) && data.listingId === listingId) {
                console.log('✅ Found existing conversation:', docSnapshot.id);
                return docSnapshot.id;
            }
        }
        
        // Create new conversation
        console.log('🆕 Creating new conversation...');
        const conversationData = {
            listingId: listingId,
            participants: [sellerUid, buyerUid],
            unread: {
                [sellerUid]: 0,
                [buyerUid]: 0
            },
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        };
        
        console.log('📝 Conversation data:', conversationData);
        const docRef = await addDoc(conversationsRef, conversationData);
        console.log('✅ New conversation created:', docRef.id);
        
        return docRef.id;
        
    } catch (error) {
        console.error('❌ Error creating/finding conversation:', error);
        throw error;
    }
}

// Initialize auto-delete when chat loads
document.addEventListener('DOMContentLoaded', () => {
    // Start auto-delete check after a short delay
    setTimeout(startAutoDeleteCheck, 5000);
});

// Export functions for global use
window.openConversation = openConversation;
window.sendMessage = sendMessage;
window.closeActiveChat = closeActiveChat;
window.showUserProfile = showUserProfile;
window.closeUserProfile = closeUserProfile;
window.viewAd = viewAd;
window.closePinnedAd = closePinnedAd;
window.showPinnedAdDetails = showPinnedAdDetails;
window.startNewMessage = startNewMessage;
window.contactSeller = contactSeller;
window.getOrCreateConversation = getOrCreateConversation;