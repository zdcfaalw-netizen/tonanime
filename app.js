// Firebase SDK imports
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    signInWithPopup, 
    GoogleAuthProvider,
    onAuthStateChanged,
    signOut,
    createUserWithEmailAndPassword
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { 
    getFirestore, 
    collection, 
    doc, 
    setDoc, 
    getDoc, 
    getDocs,
    updateDoc,
    deleteDoc,
    addDoc,
    query,
    orderBy,
    onSnapshot,
    serverTimestamp 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// Firebase Config - GANTI DENGAN CONFIG LU
const firebaseConfig = {
    apiKey: import.meta.env?.VITE_FIREBASE_API_KEY || "YOUR_API_KEY",
    authDomain: import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN || "YOUR_AUTH_DOMAIN",
    projectId: import.meta.env?.VITE_FIREBASE_PROJECT_ID || "YOUR_PROJECT_ID",
    storageBucket: import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET || "YOUR_STORAGE_BUCKET",
    messagingSenderId: import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID || "YOUR_SENDER_ID",
    appId: import.meta.env?.VITE_FIREBASE_APP_ID || "YOUR_APP_ID"
};

// Constants
const OWNER_CODE = '10529X';
const QR_IMAGES = {
    dana: 'https://i.ibb.co/placeholder-dana.png', // GANTI DENGAN QR DANA LU
    gopay: 'https://i.ibb.co/placeholder-gopay.png' // GANTI DENGAN QR GOPAY LU
};

// State
let app, auth, db;
let currentUser = null;
let userData = {
    coins: 0,
    xp: 0,
    level: 1,
    frame: 'none',
    bio: 'Bio belum diatur'
};
let selectedTopup = null;
let isOwner = false;
let editingUserId = null;

// Sample Data
const animeData = [
    { id: 1, title: 'Attack on Titan', episode: 'S4 E28', image: 'https://cdn.myanimelist.net/images/anime/10/47347.jpg', badge: 'HOT' },
    { id: 2, title: 'Demon Slayer', episode: 'S3 E11', image: 'https://cdn.myanimelist.net/images/anime/1286/99889.jpg', badge: 'NEW' },
    { id: 3, title: 'Jujutsu Kaisen', episode: 'S2 E23', image: 'https://cdn.myanimelist.net/images/anime/1171/109222.jpg', badge: null },
    { id: 4, title: 'One Piece', episode: 'E1071', image: 'https://cdn.myanimelist.net/images/anime/6/73245.jpg', badge: 'TOP' },
    { id: 5, title: 'Chainsaw Man', episode: 'E12', image: 'https://cdn.myanimelist.net/images/anime/1806/126216.jpg', badge: null },
    { id: 6, title: 'Spy x Family', episode: 'S2 E12', image: 'https://cdn.myanimelist.net/images/anime/1441/122795.jpg', badge: null }
];

const shopItems = [
    { id: 'frame_rainbow', name: 'Rainbow Frame', desc: 'Border animasi warna-warni', price: 5000, type: 'frame', value: 'rainbow' },
    { id: 'frame_gold', name: 'Gold Frame', desc: 'Border emas premium', price: 10000, type: 'frame', value: 'gold' },
    { id: 'frame_silver', name: 'Silver Frame', desc: 'Border perak elegan', price: 3000, type: 'frame', value: 'silver' }
];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initFirebase();
    initSplash();
    initClock();
    initEventListeners();
    renderAnime();
    renderShop();
});

function initFirebase() {
    try {
        app = initializeApp(firebaseConfig);
        auth = getAuth(app);
        db = getFirestore(app);
        
        onAuthStateChanged(auth, async (user) => {
            if (user) {
                currentUser = user;
                await loadUserData(user.uid);
                showMainApp();
            } else {
                showAuthScreen();
            }
        });
    } catch (error) {
        console.error('Firebase init error:', error);
        showToast('Error initializing app');
    }
}

// Splash
function initSplash() {
    setTimeout(() => {
        const splash = document.getElementById('splash-screen');
        splash.style.opacity = '0';
        setTimeout(() => splash.classList.add('hidden'), 500);
    }, 2500);
}

// Clock
function initClock() {
    const updateTime = () => {
        const now = new Date();
        const hours = now.getHours().toString().padStart(2, '0');
        const minutes = now.getMinutes().toString().padStart(2, '0');
        document.getElementById('header-time').textContent = `${hours}:${minutes}`;
    };
    updateTime();
    setInterval(updateTime, 1000);
}

// Event Listeners
function initEventListeners() {
    // Auth
    document.getElementById('login-btn')?.addEventListener('click', loginEmail);
    document.getElementById('google-btn')?.addEventListener('click', loginGoogle);
    document.getElementById('register-link')?.addEventListener('click', registerEmail);
    
    // Topup
    document.querySelectorAll('.topup-card').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('.topup-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            selectedTopup = {
                amount: parseInt(card.dataset.amount),
                price: parseInt(card.dataset.price)
            };
            showQRModal();
        });
    });
    
    // Search
    document.getElementById('search-input')?.addEventListener('input', handleSearch);
}

// Auth Functions
async function loginEmail() {
    const email = document.getElementById('email-input').value;
    const password = document.getElementById('password-input').value;
    
    if (!email || !password) {
        showToast('Email dan password wajib diisi');
        return;
    }
    
    try {
        await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
        showToast('Login gagal: ' + error.message);
    }
}

async function loginGoogle() {
    const provider = new GoogleAuthProvider();
    try {
        await signInWithPopup(auth, provider);
    } catch (error) {
        showToast('Google login gagal: ' + error.message);
    }
}

async function registerEmail() {
    const email = document.getElementById('email-input').value;
    const password = document.getElementById('password-input').value;
    
    if (!email || !password) {
        showToast('Email dan password wajib diisi');
        return;
    }
    
    try {
        await createUserWithEmailAndPassword(auth, email, password);
        showToast('Registrasi berhasil!');
    } catch (error) {
        showToast('Registrasi gagal: ' + error.message);
    }
}

function logout() {
    signOut(auth);
    isOwner = false;
}

// Screen Navigation
function showAuthScreen() {
    document.getElementById('splash-screen')?.classList.add('hidden');
    document.getElementById('auth-screen')?.classList.remove('hidden');
    document.getElementById('main-app')?.classList.add('hidden');
}

function showMainApp() {
    document.getElementById('splash-screen')?.classList.add('hidden');
    document.getElementById('auth-screen')?.classList.add('hidden');
    document.getElementById('main-app')?.classList.remove('hidden');
    updateProfileUI();
}

function navigateTo(page) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
    
    // Show selected
    const pageEl = document.getElementById(`${page}-screen`);
    if (pageEl) pageEl.classList.add('active');
    
    const tabEl = document.querySelector(`[data-page="${page}"]`);
    if (tabEl) tabEl.classList.add('active');
    
    // Hide tab bar on owner pages
    const tabBar = document.getElementById('tab-bar');
    if (page === 'owner' || page === 'owner-users-page' || page === 'owner-anime-page' || page === 'owner-broadcast-page') {
        tabBar?.classList.add('hidden');
    } else {
        tabBar?.classList.remove('hidden');
    }
    
    // Load data
    if (page === 'profile') updateProfileUI();
    if (page === 'owner') loadOwnerDashboard();
    if (page === 'owner-users-page') loadOwnerUsers();
    if (page === 'owner-anime-page') loadOwnerAnime();
}

// Owner Functions
function showOwnerLogin() {
    document.getElementById('owner-login-modal').classList.remove('hidden');
}

function verifyOwner() {
    const code = document.getElementById('owner-code-input').value;
    if (code === OWNER_CODE) {
        isOwner = true;
        closeModal('owner-login-modal');
        navigateTo('owner');
        showToast('👑 Welcome Owner!');
    } else {
        showToast('Kode salah!');
    }
}

function showOwnerPage(page) {
    navigateTo(`owner-${page}-page`);
}

function backToOwner() {
    navigateTo('owner');
}

function exitOwner() {
    isOwner = false;
    navigateTo('home');
}

async function loadOwnerDashboard() {
    if (!db) return;
    
    // Real-time stats
    onSnapshot(collection(db, 'users'), (snap) => {
        document.getElementById('owner-total-users').textContent = snap.size;
        
        let totalCoins = 0;
        snap.forEach(doc => {
            totalCoins += doc.data().coins || 0;
        });
        document.getElementById('owner-total-coins').textContent = totalCoins.toLocaleString();
    });
    
    const transSnap = await getDocs(collection(db, 'transactions'));
    let revenue = 0;
    transSnap.forEach(doc => {
        revenue += doc.data().amount || 0;
    });
    document.getElementById('owner-revenue').textContent = 'Rp ' + revenue.toLocaleString();
}

async function loadOwnerUsers() {
    if (!db) return;
    
    onSnapshot(collection(db, 'users'), (snap) => {
        const container = document.getElementById('owner-users-list');
        container.innerHTML = '';
        
        snap.forEach(doc => {
            const user = doc.data();
            if (user.isOwner) return;
            
            container.innerHTML += `
                <div class="list-item">
                    <img src="${user.photoURL || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + doc.id}" alt="">
                    <div class="list-info">
                        <h4>${user.displayName || user.email}</h4>
                        <p>Coin: ${(user.coins || 0).toLocaleString()} • Lv.${user.level || 1}</p>
                    </div>
                    <div class="list-actions">
                        <button class="btn-icon" onclick="editUser('${doc.id}')">✏️</button>
                    </div>
                </div>
            `;
        });
    });
}

async function loadOwnerAnime() {
    const container = document.getElementById('owner-anime-list');
    container.innerHTML = animeData.map(anime => `
        <div class="list-item">
            <img src="${anime.image}" alt="${anime.title}">
            <div class="list-info">
                <h4>${anime.title}</h4>
                <p>${anime.episode}</p>
            </div>
            <div class="list-actions">
                <button class="btn-icon delete" onclick="deleteAnime(${anime.id})">🗑️</button>
            </div>
        </div>
    `).join('');
}

function showAddAnime() {
    document.getElementById('add-anime-modal').classList.remove('hidden');
}

function addNewAnime() {
    const title = document.getElementById('new-anime-title').value;
    const cover = document.getElementById('new-anime-cover').value;
    const episode = document.getElementById('new-anime-episode').value;
    
    if (title && cover) {
        animeData.push({
            id: Date.now(),
            title,
            image: cover,
            episode: episode || 'E1',
            badge: 'NEW'
        });
        closeModal('add-anime-modal');
        loadOwnerAnime();
        showToast('Anime ditambahkan!');
    }
}

function deleteAnime(id) {
    const idx = animeData.findIndex(a => a.id === id);
    if (idx > -1) {
        animeData.splice(idx, 1);
        loadOwnerAnime();
        showToast('Anime dihapus!');
    }
}

function editUser(userId) {
    editingUserId = userId;
    document.getElementById('edit-user-modal').classList.remove('hidden');
}

async function saveUserEdit() {
    if (!editingUserId || !db) return;
    
    const coins = parseInt(document.getElementById('edit-coins').value) || 0;
    const xp = parseInt(document.getElementById('edit-xp').value) || 0;
    const level = parseInt(document.getElementById('edit-level').value) || 1;
    
    await updateDoc(doc(db, 'users', editingUserId), { coins, xp, level });
    closeModal('edit-user-modal');
    showToast('User diupdate!');
}

function searchOwnerUsers() {
    const query = document.getElementById('owner-search-user').value.toLowerCase();
    const items = document.querySelectorAll('#owner-users-list .list-item');
    items.forEach(item => {
        item.style.display = item.textContent.toLowerCase().includes(query) ? 'flex' : 'none';
    });
}

async function sendBroadcast() {
    const msg = document.getElementById('broadcast-text').value;
    if (!msg || !db) return;
    
    await addDoc(collection(db, 'broadcasts'), {
        message: msg,
        sentBy: currentUser.uid,
        sentAt: serverTimestamp()
    });
    
    document.getElementById('broadcast-text').value = '';
    showToast('Broadcast terkirim!');
}

// User Data Functions
async function loadUserData(uid) {
    if (!db) {
        // Fallback to localStorage
        const saved = localStorage.getItem(`userData_${uid}`);
        if (saved) userData = JSON.parse(saved);
        updateProfileUI();
        return;
    }
    
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
        userData = { ...userData, ...userSnap.data() };
        isOwner = userSnap.data().isOwner || false;
    } else {
        // Create new user
        await setDoc(userRef, {
            uid,
            email: currentUser.email,
            displayName: currentUser.displayName,
            photoURL: currentUser.photoURL,
            ...userData,
            createdAt: serverTimestamp()
        });
    }
    
    updateProfileUI();
}

async function saveUserData() {
    if (!currentUser) return;
    
    const dataToSave = {
        ...userData,
        lastUpdated: serverTimestamp()
    };
    
    if (db) {
        await setDoc(doc(db, 'users', currentUser.uid), dataToSave, { merge: true });
    }
    
    localStorage.setItem(`userData_${currentUser.uid}`, JSON.stringify(userData));
}

function updateProfileUI() {
    if (!currentUser) return;
    
    document.getElementById('profile-name').textContent = currentUser.displayName || currentUser.email || 'User';
    document.getElementById('profile-bio').textContent = userData.bio;
    document.getElementById('profile-level').textContent = `Lv ${userData.level}`;
    document.getElementById('stat-xp').textContent = userData.xp.toLocaleString();
    document.getElementById('stat-coins').textContent = userData.coins.toLocaleString();
    document.getElementById('stat-level').textContent = userData.level;
    document.getElementById('user-coins').textContent = userData.coins.toLocaleString();
    
    const frameEl = document.getElementById('profile-frame');
    frameEl.className = 'profile-frame ' + userData.frame;
    
    if (currentUser.photoURL) {
        document.getElementById('profile-avatar-img').src = currentUser.photoURL;
        document.getElementById('header-avatar-img').src = currentUser.photoURL;
    }
}

// Shop & Topup
function renderShop() {
    const container = document.getElementById('shop-items');
    container.innerHTML = shopItems.map(item => `
        <div class="shop-item">
            <div class="shop-item-icon">🖼️</div>
            <div class="shop-item-info">
                <div class="shop-item-name">${item.name}</div>
                <div class="shop-item-desc">${item.desc}</div>
            </div>
            <button class="shop-item-price" onclick="buyItem('${item.id}')">
                ${item.price.toLocaleString()}
            </button>
        </div>
    `).join('');
}

async function buyItem(itemId) {
    const item = shopItems.find(i => i.id === itemId);
    if (!item) return;
    
    if (userData.coins < item.price) {
        showToast('❌ Koin tidak cukup!');
        return;
    }
    
    userData.coins -= item.price;
    
    if (item.type === 'frame') {
        userData.frame = item.value;
    }
    
    await saveUserData();
    updateProfileUI();
    showToast(`✅ Berhasil membeli ${item.name}!`);
}

// QR Payment
function showQRModal() {
    if (!selectedTopup) return;
    
    document.getElementById('payment-amount').textContent = selectedTopup.price.toLocaleString();
    document.getElementById('payment-coins').textContent = selectedTopup.amount.toLocaleString();
    document.getElementById('qr-image').src = QR_IMAGES.dana;
    document.getElementById('qr-app').textContent = 'DANA';
    
    document.getElementById('qr-modal').classList.remove('hidden');
    document.getElementById('payment-loading').classList.add('hidden');
    document.getElementById('confirm-payment-btn').classList.remove('hidden');
}

function switchQR(type) {
    document.querySelectorAll('.qr-tab').forEach(t => t.classList.remove('active'));
    event.target.classList.add('active');
    document.getElementById('qr-image').src = QR_IMAGES[type];
    document.getElementById('qr-app').textContent = type === 'dana' ? 'DANA' : 'Gopay';
}

async function confirmPayment() {
    document.getElementById('confirm-payment-btn').classList.add('hidden');
    document.getElementById('payment-loading').classList.remove('hidden');
    
    setTimeout(async () => {
        userData.coins += selectedTopup.amount;
        userData.xp += Math.floor(selectedTopup.amount / 100);
        
        // Level up check
        const newLevel = Math.floor(userData.xp / 1000) + 1;
        if (newLevel > userData.level) {
            userData.level = newLevel;
            showToast(`🎉 Level up! Lv ${newLevel}`);
        }
        
        await saveUserData();
        
        // Save transaction
        if (db) {
            await addDoc(collection(db, 'transactions'), {
                userId: currentUser.uid,
                userName: currentUser.displayName || currentUser.email,
                amount: selectedTopup.price,
                coins: selectedTopup.amount,
                method: document.querySelector('.qr-tab.active').textContent,
                timestamp: serverTimestamp(),
                status: 'success'
            });
        }
        
        updateProfileUI();
        closeModal('qr-modal');
        showToast(`✅ Topup berhasil! +${selectedTopup.amount.toLocaleString()} koin`);
    }, 5000);
}

// Anime & Search
function renderAnime() {
    const grid = document.getElementById('anime-grid');
    grid.innerHTML = animeData.map(anime => `
        <div class="anime-card" onclick="showToast('${anime.title} - Coming soon!')">
            <img src="${anime.image}" alt="${anime.title}" class="anime-cover">
            ${anime.badge ? `<div class="anime-badge">${anime.badge}</div>` : ''}
            <div class="anime-info">
                <div class="anime-title">${anime.title}</div>
                <div class="anime-meta">${anime.episode}</div>
            </div>
        </div>
    `).join('');
}

function handleSearch(e) {
    const query = e.target.value.toLowerCase();
    const container = document.getElementById('search-results');
    
    if (!query) {
        container.innerHTML = '';
        return;
    }
    
    const filtered = animeData.filter(a => a.title.toLowerCase().includes(query));
    container.innerHTML = filtered.map(anime => `
        <div class="anime-card" style="margin-bottom: 12px;">
            <img src="${anime.image}" alt="${anime.title}" class="anime-cover" style="height: 150px;">
            <div class="anime-info">
                <div class="anime-title">${anime.title}</div>
                <div class="anime-meta">${anime.episode}</div>
            </div>
        </div>
    `).join('');
}

// Utilities
function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    toastMessage.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3000);
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
}

// Expose functions to window
window.navigateTo = navigateTo;
window.logout = logout;
window.showOwnerLogin = showOwnerLogin;
window.verifyOwner = verifyOwner;
window.showOwnerPage = showOwnerPage;
window.backToOwner = backToOwner;
window.exitOwner = exitOwner;
window.closeModal = closeModal;
window.switchQR = switchQR;
window.confirmPayment = confirmPayment;
window.buyItem = buyItem;
window.editUser = editUser;
window.saveUserEdit = saveUserEdit;
window.searchOwnerUsers = searchOwnerUsers;
window.showAddAnime = showAddAnime;
window.addNewAnime = addNewAnime;
window.deleteAnime = deleteAnime;
window.sendBroadcast = sendBroadcast;
window.showToast = showToast;
