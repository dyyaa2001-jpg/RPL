document.addEventListener('DOMContentLoaded', function () {
    let namaUser = document.getElementById("nama");
    let emailUser = document.getElementById("email");
    let pesanUser = document.getElementById("pesan");
    let ratingInput = document.getElementById("rating");
    let kirimPesan = document.getElementById("kirim");
    let board = document.querySelector('.board');

    // Default avatar
    const defaultAvatar = "buletin-pic/avatar.png";

    // Key for localStorage
    const STORAGE_KEY = 'buletin_messages';
    const USER_RATINGS_KEY = 'buletin_user_ratings';

    // Message ID counter
    let messageIdCounter = 1;

    // Current session email for own message detection
    let currentSessionEmail = null;

    // Star rating functionality for input form
    const stars = document.querySelectorAll('.stars .star');
    let currentRating = 0;

    stars.forEach(star => {
        star.addEventListener('click', function() {
            currentRating = parseInt(this.getAttribute('data-value'));
            ratingInput.value = currentRating;
            updateStars(currentRating);
        });

        star.addEventListener('mouseover', function() {
            const value = parseInt(this.getAttribute('data-value'));
            updateStars(value);
        });

        star.addEventListener('mouseout', function() {
            updateStars(currentRating);
        });
    });

    function updateStars(rating) {
        stars.forEach(star => {
            const value = parseInt(star.getAttribute('data-value'));
            if (value <= rating) {
                star.classList.add('active');
            } else {
                star.classList.remove('active');
            }
        });
    }

    // Function to generate star HTML based on rating (for display)
    function generateStarsDisplayHTML(rating) {
        let starsHTML = '<div class="star-display">';
        for (let i = 1; i <= 5; i++) {
            if (i <= rating) {
                starsHTML += '<span class="star-filled">★</span>';
            } else {
                starsHTML += '<span class="star-empty">★</span>';
            }
        }
        starsHTML += '</div>';
        return starsHTML;
    }

    // Function to generate interactive stars HTML
    function generateInteractiveStarsHTML(rating = 0) {
        let starsHTML = '<div class="stars-interactive">';
        for (let i = 1; i <= 5; i++) {
            if (i <= rating) {
                starsHTML += '<span class="star active" data-value="' + i + '">★</span>';
            } else {
                starsHTML += '<span class="star" data-value="' + i + '">★</span>';
            }
        }
        starsHTML += '</div>';
        return starsHTML;
    }

    // Function to load user ratings from localStorage
    function loadUserRatings() {
        const storedRatings = localStorage.getItem(USER_RATINGS_KEY);
        if (storedRatings) {
            return JSON.parse(storedRatings);
        }
        return {};
    }

    // Function to save user ratings to localStorage
    function saveUserRatings(ratings) {
        localStorage.setItem(USER_RATINGS_KEY, JSON.stringify(ratings));
    }

    // Function to setup interactive rating on a message element (skip if own new message)
    function setupInteractiveRating(messageElement, msgId, isOwnNew = false) {
        if (isOwnNew) return; // Skip for own new message

        const interactiveStars = messageElement.querySelector('.stars-interactive');
        if (!interactiveStars) return;

        const stars = interactiveStars.querySelectorAll('.star');
        const userRatings = loadUserRatings();
        const currentUserRating = userRatings[msgId] || 0;

        // Update display based on saved rating
        updateInteractiveStars(stars, currentUserRating);

        stars.forEach(star => {
            star.addEventListener('click', function() {
                const value = parseInt(this.getAttribute('data-value'));
                
                // Toggle: if clicking same rating, remove it
                if (userRatings[msgId] === value) {
                    userRatings[msgId] = 0;
                } else {
                    userRatings[msgId] = value;
                }
                
                saveUserRatings(userRatings);
                updateInteractiveStars(stars, userRatings[msgId]);
                updateRatingDisplay(messageElement, userRatings[msgId]);
            });

            star.addEventListener('mouseover', function() {
                const value = parseInt(this.getAttribute('data-value'));
                updateInteractiveStars(stars, value);
            });

            star.addEventListener('mouseout', function() {
                updateInteractiveStars(stars, currentUserRating);
            });
        });
    }

    function updateInteractiveStars(stars, rating) {
        stars.forEach(star => {
            const value = parseInt(star.getAttribute('data-value'));
            if (value <= rating) {
                star.classList.add('active');
            } else {
                star.classList.remove('active');
            }
        });
    }

    function updateRatingDisplay(messageElement, rating) {
        let ratingDisplay = messageElement.querySelector('.current-rating');
        if (!ratingDisplay) {
            ratingDisplay = document.createElement('span');
            ratingDisplay.className = 'current-rating';
            messageElement.querySelector('.user-rating').appendChild(ratingDisplay);
        }
        ratingDisplay.textContent = rating > 0 ? 'Rating: ' + rating + '/5' : 'Belum ada rating';
    }

    // Function to delete message
    function deleteMessage(msgId) {
        const messageElement = document.querySelector(`[data-message-id="${msgId}"]`);
        if (messageElement) {
            messageElement.remove();
            saveMessages();
            // Remove user ratings for this message
            const userRatings = loadUserRatings();
            delete userRatings[msgId];
            saveUserRatings(userRatings);
        }
    }

    // Function to load messages from localStorage
    function loadMessages() {
        const storedMessages = localStorage.getItem(STORAGE_KEY);
        if (storedMessages) {
            const messages = JSON.parse(storedMessages);
            let maxId = 0;
            messages.forEach(function(msg) {
                displayMessage(msg.nama, msg.email, msg.pesan, msg.rating, msg.id, false);
                if (msg.id > maxId) maxId = msg.id;
            });
            messageIdCounter = maxId + 1;
        }
        // Setup for initial admin message (msgId 0)
        const initialMessage = board.querySelector('.text[data-message-id="0"]');
        if (initialMessage) {
            setupInteractiveRating(initialMessage, 0, false);
        }
    }

    // Function to save messages to localStorage
    function saveMessages() {
        const messageElements = board.querySelectorAll('.text');
        const messages = [];
        
        messageElements.forEach(function(msgElement) {
            const nama = msgElement.querySelector('.guest-name').textContent;
            const email = msgElement.querySelector('.guest-email').textContent;
            const pesan = msgElement.querySelector('.guest-text').textContent.replace(/"/g, '');
            const ratingElement = msgElement.querySelector('.rating-value');
            const rating = ratingElement ? ratingElement.getAttribute('data-rating') : 0;
            const msgId = msgElement.getAttribute('data-message-id') || 0;
            
            messages.push({ id: parseInt(msgId), nama: nama, email: email, pesan: pesan, rating: rating });
        });
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    }

    // Function to display a message on the board
    function displayMessage(nama, email, pesan, rating = 0, msgId = null, isOwnNew = false) {
        if (msgId === null) {
            msgId = messageIdCounter++;
        }

        const newEntry = document.createElement('div');
        newEntry.classList.add('text');
        newEntry.setAttribute('data-message-id', msgId);

        const userRatings = loadUserRatings();
        const userRating = userRatings[msgId] || 0;

        newEntry.innerHTML = `
            <header class="header">
                <img src="${defaultAvatar}" class="guest-profile">

                <div class="guest-info">
                    <h6 class="guest-name">${nama}</h6>
                    <p class="guest-email">${email}</p>
                </div>
                <button class="delete-btn" onclick="deleteMessage(${msgId})" title="Hapus pesan">🗑️</button>
            </header>

            <div class="text-wrap">
                <div class="pesan">
                    <p class="guest-text">"${pesan}"</p>
                    <span class="rate">
                        ${generateStarsDisplayHTML(rating)}
                    </span>
                </div>
            </div>
            <span class="rating-value" data-rating="${rating}" style="display: none;"></span>
            <div class="user-rating">
                <p class="rating-label">Beri rating:</p>
                ${generateInteractiveStarsHTML(userRating)}
                <span class="current-rating">${userRating > 0 ? 'Rating: ' + userRating + '/5' : 'Belum ada rating'}</span>
            </div>
        `;

        board.appendChild(newEntry);
        
        // Setup interactive rating unless it's own new message
        setupInteractiveRating(newEntry, msgId, isOwnNew);
    }

    // Load existing messages on page load
    loadMessages();

    // Event listener for sending messages
    kirimPesan.addEventListener('click', function (event) {
        event.preventDefault();

        const namaInput = namaUser.value;
        const emailInput = emailUser.value;
        const pesanInput = pesanUser.value;
        const ratingValue = currentRating;

        if (namaInput == '' || emailInput == '' || pesanInput == '') {
            alert('Mohon lengkapi semua kolom!');
            return;
        }

        // Set current session email
        currentSessionEmail = emailInput.toLowerCase();

        // Display the new message as own new (no interactive rating)
        displayMessage(namaInput, emailInput, pesanInput, ratingValue, messageIdCounter, true);

        // Save to localStorage
        saveMessages();

        // Clear form
        namaUser.value = '';
        emailUser.value = '';
        pesanUser.value = '';
        currentRating = 0;
        ratingInput.value = 0;
        updateStars(0);
    });

    // Make deleteMessage globally accessible
    window.deleteMessage = deleteMessage;
});

