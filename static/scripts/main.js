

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
        currentQrId: null,
        windowOrder: {
            main_window: 1,
            settings_window: 2,
            new_tickets_window: 3
        },
    };

    startup()

    async function startup() {
        await new Promise(r => setTimeout(r, 1000));
        if (await checkSavedToken()) {
            DOM.loginWindow.remove()
            DOM.mainWindow.classList.remove("hidden")
            DOM.bottomBar.classList.remove("hidden")
        }
        else {
            DOM.loginWindow.classList.remove("hidden")
        }
        DOM.backgroundAni.remove()

        if (CONFIG.IS_APP) {
            Array.from(document.getElementsByTagName("button")).forEach(button => {
                button.addEventListener("touchstart", buttonClick);
            })
        }

    }


    async function checkSavedToken() {
        if (CONFIG.IS_APP) {
            const saved = Android.getUsrToken()
            if (saved){
                STATE.userToken = saved
            }
        }
        else {
            if (document.cookie){
                STATE.userToken = document.cookie
            }
            
        }
        return await buildui()
        
    }

    async function checkTokenValidity() {
        const response = await fetch(`${CONFIG.SERVER_URL}/checkToken`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                token: STATE.userToken
            })
        });
        
        return response
    }

    async function login(){
        if (CONFIG.IS_APP){Android.dance()}
        
        loginData = await checkLoginVal()

        if (!loginData){return}

        const response = await fetch(`${CONFIG.SERVER_URL}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(loginData)
        });
    
        const data = await response.json();

        
        if (!response.ok) {
            message("Login failed. No connection to server.")
            throw new Error(data.error || 'Login failed');
        }

        if (data.token) {
            
            DOM.loginAni.classList.remove("hidden")
            const welcometext = document.createElement("a");
            welcometext.innerText = "Welcome " + loginData.username
            welcometext.style.marginTop = "100px"
            DOM.loginAni.appendChild(welcometext)

            await new Promise(r => setTimeout(r, 3000));

            DOM.loginWindow.remove()
            DOM.loginAni.remove()
            DOM.mainWindow.classList.remove("hidden")
            DOM.bottomBar.classList.remove("hidden")
            STATE.userToken = data.token
            if (CONFIG.IS_APP){
                Android.sendUsrToken(STATE.userToken)
            }
            else {
                document.cookie = STATE.userToken
            }
            
            buildui()
        }
        else {
            message("Login failed. Username and password combination not known.")
        }

    }

    async function logout() {
        if (CONFIG.IS_APP) {
            Android.delUsrToken()
            Android.dance()
            STATE.userToken = ""
            location.reload()
        }
        else {
            document.cookie = "false"
            STATE.userToken = ""
            location.reload()
        }
    }

    async function register(){
        

        const response = await fetch(`${CONFIG.SERVER_URL}/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: DOM.usernameInput.value,
                password: DOM.passwordInput.value
            })
        });
    
        const data = await response.json();

        
        if (!response.ok) {
        throw new Error(data.error || 'Login failed');
        }
    
    }

    async function getprofile(){
        const response = await fetch(`${CONFIG.SERVER_URL}/getprofile`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                token: STATE.userToken
            })
        });

        const data = await response.json();

        return data
    }

    function extendqr(id){

        const qrElement = document.getElementById(`qr_${id}`)

        if (STATE.currentQrId == id) {
            qrElement.classList.add("hidden")
            qrElement.parentElement.style.height = "100px"
            STATE.currentQrId = ""
            return
        }

        Array.from(document.getElementsByClassName("qrcontainer")).forEach(qrContainer => {
            qrContainer.classList.add("hidden")
            qrContainer.parentElement.style.height = "100px"
        })

        qrElement.classList.remove("hidden")
        qrElement.parentElement.style.height = "300px"

        STATE.currentQrId = id

    }
    
    async function buildui() {

        var id = 0
        profiledata = await getprofile()

        if (!profiledata){return false}

        profiledata.tickets.forEach(ticket => {
            const ticket_container = document.createElement("div");
            const qrcontainer = document.createElement("div");

            ticket_container.classList.add("innercontainer")
            ticket_container.classList.add("standard-text")
            try {
                ticket_container.innerText = `${ticket.name}\r\nStart: ${ticket.start.replace("T", " ")}`;
            }
            catch {
                ticket_container.innerText = "ERROR"
            }
            ticket_container.id = `ticket_${id}`
            ticket_container.setAttribute("onclick", `extendqr('${id}')`);
            
            qrcontainer.id = `qr_${id}`
            qrcontainer.classList.add("qrcontainer")
            qrcontainer.classList.add("hidden")

            const qrcode = new QRCode(qrcontainer, {
                text: ticket.token,
                width: 256,
                height: 256,
                colorDark : "#000",
                colorLight : "#dc3296",
                correctLevel : QRCode.CorrectLevel.H
            });
            ticket_container.appendChild(qrcontainer);
            DOM.mainWindow.appendChild(ticket_container);

            id++;
            
        });
        const empty_container = document.createElement("div");
        empty_container.style.height = "100px"
        DOM.mainWindow.appendChild(empty_container);
        return true
    }

    async function open_window(element){
        if (CONFIG.IS_APP){Android.jump()}

        const currentWindow = document.getElementById(STATE.currentWindow)
        const newWindow = document.getElementById(element)

        if (STATE.currentWindow == element){return}
        if (STATE.windowOrder[element]>STATE.windowOrder[STATE.currentWindow]) {
            newWindow.style.animation = "main_window_appear_right 0.5s"
            currentWindow.style.animation = "main_window_disappear_left 0.5s"
        }

        else {
            newWindow.style.animation = "main_window_appear_left 0.5s"
            currentWindow.style.animation = "main_window_disappear_right 0.5s"
        }

        newWindow.classList.remove("hidden")
        document.getElementById(`${element}_icon`).style.filter = "invert(100%)"
        document.getElementById(`${STATE.currentWindow}_icon`).style.filter = ""

        await new Promise(r => setTimeout(r, 500));
        currentWindow.classList.add("hidden")
        STATE.currentWindow = element


    }

    function addInvitee(){
        const textfield = document.createElement("input")
        const plusbutton = document.createElement("button")

        textfield.classList.add("textfield")
        textfield.classList.add("textfield-small")
        textfield.classList.add("invitee-name")
        textfield.placeholder = "Invitee"

        plusbutton.classList.add("button-small")
        plusbutton.classList.add("standard-text")
        plusbutton.classList.add("button-pink")
        plusbutton.innerText = "+"
        plusbutton.setAttribute("onclick","addInvitee()");
        if (CONFIG.IS_APP){plusbutton.addEventListener("touchstart", buttonClick)}
        

        DOM.inviteeWindow.appendChild(textfield)
        DOM.inviteeWindow.appendChild(plusbutton)


    }

    async function createNewEvent() {
        var invitees_array = []

        const eventName = document.getElementById("event_name_input").value
        const startTime = document.getElementById("event_time_input").value

        Array.from(document.getElementsByClassName("invitee-name")).forEach(textfield => {
            invitees_array.push(textfield.value)
            })


        const response = await fetch(`${CONFIG.SERVER_URL}/createNewEvent`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                token: STATE.userToken,
                name: eventName,
                start: startTime,
                invitees: invitees_array
            })
        });

        const data = await response.json();
        message(data.join('\n'))
        
    }

    async function message(text, color= "#515151") {
        const message_container = document.createElement("div");
        message_container.classList.add("message")
        message_container.classList.add("standard-text")

        message_container.style.backgroundColor = color
        message_container.innerText = text
        message_container.style.animation = "appear_top 0.5s"
        document.body.appendChild(message_container);

        await new Promise(r => setTimeout(r, 2000));
        message_container.style.animation = "disappear_top 0.5s"
        await new Promise(r => setTimeout(r, 490));
        message_container.remove()
    }

    function checkLoginVal(){
        var username = DOM.usernameInput.value
        var password = DOM.passwordInput.value

        username = username.trimEnd()
        password = password.trimEnd()

        if ((username.includes(' ')) || (password.includes(' '))) {
            message("Whitepaces are not allowed.")
            return false
        }
        return {
            username: username,
            password: password
        }
    }

    async function buttonClick(){
        await new Promise(r => setTimeout(r, 200));
        DOM.clickSound.play()
        Android.jump()
    }