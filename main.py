from flask import Flask, render_template, request, jsonify
import random
import string
import json
from flask_cors import CORS
from hashlib import sha256

app = Flask(__name__)
CORS(app)

active_users = {}
active_users_reverse = {}

@app.route('/')
def home():
    return render_template('main.html')

@app.route('/login', methods=['POST'])
def login():
    global active_users
    data = request.get_json()
    try:
        with open(data['username'] + ".json", 'r') as file:
            userdata = json.load(file)
    except:
            return jsonify({
                "message": "Login failed"
            })
    if (userdata['password'] == sha_enconde(data['password'])):
        if data['username'] in active_users_reverse:
            del active_users[active_users_reverse[data['username']]]
            del active_users_reverse[data['username']]
        usertoken = generate_token()
        active_users[usertoken] = data['username']
        active_users_reverse[data['username']] = usertoken
        return jsonify({
                "message": "Login successful",
                "token": usertoken
        })
    return jsonify({
    "message": "Login failed"
    })

@app.route('/getprofile', methods=['POST'])
def getprofile():
    global active_users

    data = request.get_json()
    if data['token'] in active_users:
        with open(active_users[data['token']] + ".json", 'r') as file:
            userdata = json.load(file)
            del userdata['password']
        return userdata
    else :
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
    
    with open(username + ".json", "w") as file:
        json.dump(new_account, file, indent=4) 
    return jsonify({
            "message": "Register successful",
            "token": generate_token()
    })

@app.route('/createNewEvent', methods=['POST'])
def createNewEvent():
    global active_users
    data = request.get_json()
    all_errors = []

    if data['token'] in active_users:
        
        for name in data['invitees']:
            filename = name + ".json"
            new_ticket = {"name": data['name'], "start": data['start'], "token": generate_token()}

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
    else :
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