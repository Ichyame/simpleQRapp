const App = (() => {

    const CONFIG = {
        SERVER_URL: document.body.dataset.app === 'true' ?
            "https://ichame.pythonanywhere.com/" :
            "http://127.0.0.1:5000/",
        IS_APP: document.body.dataset.app === 'true',
        ANIMATION_DURATION: 500,
        MESSAGE_DURATION: 2500,
    };

    const DOM = {
        body: document.body,
        backgroundAni: document.getElementById("background-ani"),
        loginWindow: document.getElementById("login"),
        loginAni: document.getElementById("login-ani"),
        mainWindow: document.getElementById("main_window"),
        settingsWindow: document.getElementById("settings_window"),
        newTicketsWindow: document.getElementById("new_tickets_window"),
        bottomBar: document.getElementById("bottombar"),
        usernameInput: document.getElementById("username_input"),
        passwordInput: document.getElementById("password_input"),
        eventNameInput: document.getElementById("event_name_input"),
        eventTimeInput: document.getElementById("event_time_input"),
        inviteeWindow: document.getElementById("invitee-window"),
        clickSound: document.getElementById("click_sound"),
        windows: document.querySelectorAll(".mainwindow"),
        icons: document.querySelectorAll(".bottomicon"),
    };

    const STATE = {
        userToken: null,
        currentWindow: "main_window",
        expandedQrId: null,
        windowOrder: {
            main_window: 1,
            settings_window: 2,
            new_tickets_window: 3
        },
    };

    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    const apiService = {
        async post(endpoint, body = {}, needsAuth = true) {
            if (needsAuth && !STATE.userToken) {
                throw new Error("Authentication token is missing.");
            }

            const payload = needsAuth ? { ...body, token: STATE.userToken } : body;

            try {
                const response = await fetch(`${CONFIG.SERVER_URL}${endpoint}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload),
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || `Request failed: ${response.statusText}`);
                }
                return data;
            } catch (error) {
                console.error(`API Error at ${endpoint}:`, error);
                ui.showMessage(`Error: ${error.message}`);
                return null;
            }
        },
    };

    const tokenService = {
        get() {
            return CONFIG.IS_APP ? Android.getUsrToken() : document.cookie;
        },
        set(token) {
            STATE.userToken = token;
            if (CONFIG.IS_APP) {
                Android.sendUsrToken(token);
            } else {
                document.cookie = `${token}; path=/; max-age=31536000; SameSite=Strict;`;
            }
        },
        clear() {
            STATE.userToken = null;
            if (CONFIG.IS_APP) {
                Android.delUsrToken();
            } else {
                document.cookie = "";
            }
        },
    };


    const ui = {
        async showMessage(text, color = "#515151") {
            const messageEl = document.createElement("div");
            messageEl.className = "message standard-text";
            messageEl.textContent = text;
            messageEl.style.backgroundColor = color;
            messageEl.style.animation = `appear_top ${CONFIG.ANIMATION_DURATION}ms`;

            DOM.body.appendChild(messageEl);
            await sleep(CONFIG.MESSAGE_DURATION);

            messageEl.style.animation = `disappear_top ${CONFIG.ANIMATION_DURATION}ms`;
            await sleep(CONFIG.ANIMATION_DURATION - 10);
            messageEl.remove();
        },

        async buildTicketList() {
            const profileData = await apiService.post("getprofile");
            if (!profileData || !profileData.tickets) return false;

            DOM.mainWindow.innerHTML = '';

            profileData.tickets.forEach((ticket, id) => {
                const ticketContainer = document.createElement("div");
                ticketContainer.className = "innercontainer standard-text";
                ticketContainer.dataset.ticketId = id;

                const ticketDate = ticket.start ? new Date(ticket.start).toLocaleString() : "No date";
                ticketContainer.innerHTML = `
                    <span>${ticket.name}</span>
                    <small>Start: ${ticketDate.replace("T", " ")}</small>
                `;

                const qrContainer = document.createElement("div");
                qrContainer.id = `qr_${id}`;
                qrContainer.className = "qrcontainer hidden";

                new QRCode(qrContainer, {
                    text: ticket.token,
                    width: 200,
                    height: 200,
                    colorDark: '#000',
                    colorLight: '#dc3296',
                    correctLevel: QRCode.CorrectLevel.H
                });

                ticketContainer.appendChild(qrContainer);
                DOM.mainWindow.appendChild(ticketContainer);
            });

            const spacer = document.createElement("div");
            spacer.style.height = "100px";
            DOM.mainWindow.appendChild(spacer);
            return true;
        },

        toggleQrCode(id) {

            if (STATE.expandedQrId !== null && STATE.expandedQrId !== id) {
                const prevTicketContainer = document.querySelector(`[data-ticket-id='${STATE.expandedQrId}']`);
                prevTicketContainer?.classList.remove("is-expanded");
                document.getElementById(`qr_${STATE.expandedQrId}`)?.classList.add("hidden");
            }

            const ticketContainer = document.querySelector(`[data-ticket-id='${id}']`);
            const qrContainer = document.getElementById(`qr_${id}`);

            if (ticketContainer && qrContainer) {
                const isExpanded = ticketContainer.classList.toggle("is-expanded");
                qrContainer.classList.toggle("hidden", !isExpanded);
                STATE.expandedQrId = isExpanded ? id : null;
            }
        },

        async switchWindow(newWindowId) {
            if (STATE.currentWindow === newWindowId) return;

            const currentWindowEl = document.getElementById(STATE.currentWindow);
            const newWindowEl = document.getElementById(newWindowId);
            if (!currentWindowEl || !newWindowEl) return;

            const isMovingForward = STATE.windowOrder[newWindowId] > STATE.windowOrder[STATE.currentWindow];
            const disappearClass = isMovingForward ? 'disappear-left' : 'disappear-right';
            const appearClass = isMovingForward ? 'appear-right' : 'appear-left';

            currentWindowEl.classList.add(disappearClass);
            newWindowEl.classList.remove('hidden');
            newWindowEl.classList.add(appearClass);

            DOM.icons.forEach(icon => icon.classList.remove('is-active-icon'));
            document.getElementById(`${newWindowId}_icon`)?.classList.add('is-active-icon');

            await sleep(CONFIG.ANIMATION_DURATION);

            currentWindowEl.classList.add('hidden');
            currentWindowEl.classList.remove(disappearClass);
            newWindowEl.classList.remove(appearClass);

            STATE.currentWindow = newWindowId;
        },
    };

    const handlers = {
        async handleLogin() {
            const username = DOM.usernameInput.value.trim();
            const password = DOM.passwordInput.value.trim();

            if (!username || !password) {
                return ui.showMessage("Username and password cannot be empty.");
            }
            if (/\s/.test(username) || /\s/.test(password)) {
                return ui.showMessage("Spaces are not allowed in username or password.");
            }

            if (CONFIG.IS_APP) Android.dance();

            const data = await apiService.post("login", { username, password }, false);
            if (data && data.token) {
                tokenService.set(data.token);
                await this.showMainApp(username);
            } else {
                ui.showMessage("Login failed. Please check your credentials.");
            }
        },
        
        async handleRegister() {
            const username = DOM.usernameInput.value.trim();
            const password = DOM.passwordInput.value.trim();

            if (!username || !password) return ui.showMessage("Please provide a username and password.");
            
            const data = await apiService.post("register", { username, password }, false);
            if(data) {
                ui.showMessage("Registration successful! You can now log in.");
            }
        },

        handleLogout() {
            tokenService.clear();
            if (CONFIG.IS_APP) Android.dance();
            location.reload();
        },
        
        async handleCreateEvent() {
            const invitees = [...document.querySelectorAll(".invitee-name")].map(input => input.value).filter(Boolean);
            const eventName = DOM.eventNameInput.value;
            const startTime = DOM.eventTimeInput.value;

            if (!eventName || !startTime) {
                return ui.showMessage("Event name and start time are required.");
            }

            const data = await apiService.post("createNewEvent", {
                name: eventName,
                start: startTime,
                invitees: invitees,
            });

            if (data) {
                ui.showMessage(data.join('\n'));
                await ui.buildTicketList();
                ui.switchWindow("main_window");
            }
        },
        
        handleAddInvitee() {
            const container = document.createElement("div");
            container.className = "invitee-row";
            container.innerHTML = `
                <input type="text" class="textfield textfield-small invitee-name" placeholder="Invitee">
                <button class="button-small standard-text button-red">-</button>
            `;
            
            container.querySelector("button").addEventListener("click", () => container.remove());

            DOM.inviteeWindow.appendChild(container);
        },

        async handleUiInteraction() {
            await sleep(50);
            DOM.clickSound.play();
            if (CONFIG.IS_APP) Android.jump();
        },
        
        async showMainApp(username) {
            if (username) {
                DOM.loginAni.innerHTML = `<img src="static/cb-phone.png" class="phone phone-jumping" alt=""><br><a>Welcome ${username}</a>`;
                DOM.loginWindow.classList.add("hidden");
                DOM.loginAni.classList.remove("hidden");
                await sleep(3000);
                DOM.loginAni.classList.add("hidden");
            } else {
                DOM.loginWindow.classList.add("hidden");
            }

            await ui.buildTicketList();
            DOM.mainWindow.classList.remove("hidden");
            DOM.bottomBar.classList.remove("hidden");
            document.getElementById(`${STATE.currentWindow}_icon`)?.classList.add('is-active-icon');
        }
    };
    
    function bindEvents() {
        DOM.mainWindow.addEventListener("click", (e) => {
            const ticketContainer = e.target.closest(".innercontainer");
            if (ticketContainer) {
                handlers.handleUiInteraction();
                ui.toggleQrCode(ticketContainer.dataset.ticketId);
            }
        });

        document.querySelector("button[onclick='login()']").addEventListener("click", () => handlers.handleLogin());
        document.querySelector("button[onclick='register()']").addEventListener("click", () => handlers.handleRegister());
        document.querySelector("button[onclick='logout()']").addEventListener("click", () => handlers.handleLogout());
        document.querySelector("button[onclick='addInvitee()']").addEventListener("click", () => handlers.handleAddInvitee());
        document.querySelector("button[onclick='createNewEvent()']").addEventListener("click", () => handlers.handleCreateEvent());

        DOM.bottomBar.addEventListener("click", (e) => {
            const icon = e.target.closest(".bottomicon");
            if (icon) {
                handlers.handleUiInteraction();
                const windowId = icon.getAttribute("onclick").match(/'([^']+)'/)[1];
                ui.switchWindow(windowId);
            }
        });
    }

    async function init() {
        console.log("App initialized. Running in", CONFIG.IS_APP ? "App mode." : "Web mode.");
        
        await sleep(1000);

        const savedToken = tokenService.get();
        if (savedToken) {
            STATE.userToken = savedToken;
            await handlers.showMainApp();
        } else {
            DOM.loginWindow.classList.remove("hidden");
        }
        
        DOM.backgroundAni.remove();
        bindEvents();
    }

    return { init };

})();

document.addEventListener("DOMContentLoaded", App.init);