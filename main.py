from flask import Flask, render_template, request, jsonify
import random
import string
import json
import pathlib
from flask_cors import CORS
from hashlib import sha256

app = Flask(__name__)
CORS(app)

ACTIVE_USERS = {}
ACTIVE_USERS_REVERSE = {}

SCRIPT_DIR = pathlib.Path(__file__).parent


@app.route('/')
def home():
    return render_template('main.html')


@app.route('/login', methods=['POST'])
def login():
    global ACTIVE_USERS
    data = request.get_json()
    userfile = SCRIPT_DIR / "users" / f"{data['username']}.json"
    try:
        with open(userfile, 'r') as file:
            userdata = json.load(file)
    except Exception as error:
        print(error)
        return jsonify({
            "message": "Login failed"
        })
    if (userdata['password'] == sha_enconde(data['password'])):
        if data['username'] in ACTIVE_USERS_REVERSE:
            del ACTIVE_USERS[ACTIVE_USERS_REVERSE[data['username']]]
            del ACTIVE_USERS_REVERSE[data['username']]
        usertoken = generate_token()
        ACTIVE_USERS[usertoken] = data['username']
        ACTIVE_USERS_REVERSE[data['username']] = usertoken
        return jsonify({
                "message": "Login successful",
                "token": usertoken
        })
    return jsonify({
        "message": "Login failed"
    })


@app.route('/getprofile', methods=['POST'])
def getprofile():
    global ACTIVE_USERS

    data = request.get_json()
    if data['token'] in ACTIVE_USERS:
        userfile = SCRIPT_DIR / "users" / f"{ACTIVE_USERS[data['token']]}.json"

        with open(userfile, 'r') as file:
            userdata = json.load(file)
            del userdata['password']
        return userdata
    else:
        return "false"


@app.route('/register', methods=['POST'])
def register():
    data = request.get_json()

    username = data['username']
    password = sha_enconde(data['password'])

    new_account = {
        "username": username,
        "password": password,
        "tickets": []
    }

    userfile = SCRIPT_DIR / "users" / f"{username}.json"

    with open(userfile, "w") as file:
        json.dump(new_account, file, indent=4)
    return jsonify({
            "message": "Register successful",
            "token": generate_token()
    })


@app.route('/createNewEvent', methods=['POST'])
def createNewEvent():
    global ACTIVE_USERS
    data = request.get_json()
    all_errors = []

    if data['token'] in ACTIVE_USERS:

        for name in data['invitees']:
            filename = f"users/{name}.json"
            new_ticket = {"name": data['name'],
                          "start": data['start'],
                          "token": generate_token()}

            try:
                with open(filename, 'r') as file:
                    data = json.load(file)
                data["tickets"].append(new_ticket)
            except Exception as e:
                print(f"Error reading file: {e}")
                all_errors.append("ERROR: User " + str(name) + " not found")
                continue

            try:
                with open(filename, 'w') as file:
                    json.dump(data, file, indent=4)
            except Exception as e:
                print(f"Error writing to file: {e}")
                all_errors.append("ERROR:" + str(e))

        all_errors.append("Succesfully created event")
        return all_errors
    else:
        return "false"


def sha_enconde(password):
    return sha256(password.encode('utf-8')).hexdigest()


def generate_token():
    characters = string.ascii_letters + string.digits
    token = ''.join(random.choices(characters, k=16))
    return token


if __name__ == '__main__':
    # app.run(host="0.0.0.0", debug=True, ssl_context='adhoc')
    app.run(host="0.0.0.0", debug=True)