# Simple Ticket Web App

> **⚠️ Warning: Under Heavy Development**
> This project is in its very early stages and is not complete. Features are experimental, the code is subject to major changes, and many functionalities are not yet implemented. It is currently intended for development and demonstration purposes only.

A minimalist web application for creating and managing event tickets. Users can register, log in, create new events, and view their tickets as unique QR codes. The project features a Python backend (Flask) and a vanilla JavaScript frontend designed as a single-page application.



***

## Features

* ✅ **User Authentication:** Secure user registration and login system.
* ✅ **Event Creation:** Simple interface for creating new events with a name, date, and invitees.
* ✅ **Dynamic QR Codes:** Each ticket is assigned a unique token, which is displayed as a scannable QR code.
* ✅ **SPA Interface:** A smooth, single-page application experience with animated window transitions, built with vanilla JavaScript.

***

## Tech Stack

* **Frontend:** HTML5, CSS3, Vanilla JavaScript
* **Backend:** Python (Flask/FastAPI recommended)
* **QR Code Generation:** [qrcode.js](https://github.com/davidshimjs/qrcodejs) library

***

## Getting Started

Follow these instructions to get a local copy of the project up and running on your machine for development.

### **Prerequisites**

Make sure you have **Python 3.8+** and **pip** installed on your system. You can verify this by running:
```sh
python --version
pip --version
```

### **Setup and Installation**

1.  **Clone the repository:**
    ```sh
    git clone https://github.com/Ichyame/simpleQRapp.git
    cd simple-ticket-app
    ```

2.  **Create and activate a virtual environment:**
    This isolates the project's dependencies from your system.

    * On **macOS/Linux**:
        ```sh
        python3 -m venv venv
        source venv/bin/activate
        ```
    * On **Windows**:
        ```sh
        python -m venv venv
        .\venv\Scripts\activate
        ```

3.  **Install Python dependencies:**
    The `requirements.txt` file contains all the necessary Python packages for the backend.
    ```sh
    pip install -r requirements.txt
    ```
***

## Future Plans (To-Do)

This project is far from finished. Here are some of the planned features and improvements:
* [ ] Robust frontend form validation.
* [ ] More comprehensive error handling and user feedback messages.
* [ ] Functionality to edit or delete existing events.
* [ ] A proper database integration (e.g., SQLite, PostgreSQL).
* [ ] Profile management for users.
* [ ] Refined UI/UX and improved mobile responsiveness.
* [ ] Writing tests for the backend API.