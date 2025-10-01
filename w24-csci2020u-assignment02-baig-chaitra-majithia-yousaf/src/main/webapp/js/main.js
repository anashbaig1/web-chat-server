document.getElementById('create-room').addEventListener('click', createAndJoinRoom);
document.getElementById('send-message').addEventListener('click', sendMessage);
document.getElementById('chat-input').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
        sendMessage();
    }
});
document.addEventListener('DOMContentLoaded', function() {
    // Fetch and display the list of chat rooms when the page loads
    fetchRoomList();
});

let websocket = null;
let currentRoom = null;
let username = null;

function getUsername() {
    // If the username is not already set, prompt for it
    if (!username) {
        username = prompt("Please enter your username:", "HarryPotter");
        // Check if the user clicked "cancel" and handle accordingly
        if (username === null) {
            // User cancelled the prompt, handle as needed
            return false;
        }
    }
    return true;
}

function fetchRoomList() {
    fetch('/WSChatServer-1.0-SNAPSHOT/chat-servlet?action=list')
        .then(response => response.json())
        .then(rooms => {
            const roomListElement = document.getElementById('room-list');
            roomListElement.innerHTML = ''; // Clear existing list
            rooms.forEach(roomCode => {
                console.log(`Room: ${roomCode}, Current Room: ${currentRoom}`); // Debugging line
                const listItem = document.createElement('li');
                const actionButton = document.createElement('button');

                if (currentRoom === roomCode) {
                    // Change text to "Leave" if this is the current room
                    actionButton.textContent = `Leave ${roomCode}`;
                    actionButton.addEventListener('click', () => {
                        leaveRoom();
                        fetchRoomList(); // Refresh the list after leaving the room
                    });
                } else {
                    // Otherwise, use "Join"
                    actionButton.textContent = `Join ${roomCode}`;
                    actionButton.addEventListener('click', () => joinRoom(roomCode));
                }

                listItem.appendChild(actionButton);
                roomListElement.appendChild(listItem);
            });
        })
        .catch(error => console.error('Error fetching room list:', error));
}

function createAndJoinRoom() {
    document.getElementById('chat-messages').innerHTML = '';
    if (getUsername()) {
        // Clear the chat messages

        fetch('/WSChatServer-1.0-SNAPSHOT/chat-servlet')
            .then(response => response.text())
            .then(roomCode => {
                currentRoom = roomCode; // Set the current room
                document.getElementById('room-id').textContent = roomCode;
                document.getElementById('chat-room').style.display = 'block';
                fetchRoomList(); // Update room list to reflect the change in the button text
                document.querySelectorAll('#room-list button').forEach(button => {
                    if (button.textContent.includes(roomCode)) {
                        button.textContent = `Leave ${roomCode}`;
                        button.removeEventListener('click', joinRoom); // Remove old event listener
                        button.addEventListener('click', leaveRoom); // Add new event listener
                    }
                });
            })
            .catch(error => console.error('Error fetching room code:', error));
    }
}

function joinRoom(roomCode) {
    if (getUsername()) {
        if (websocket !== null) {
            websocket.close();
        }

        // Clear the chat messages
        document.getElementById('chat-messages').innerHTML = '';

        currentRoom = roomCode; // Set the current room before establishing a new WebSocket
        document.getElementById('room-id').textContent = roomCode;
        document.getElementById('chat-room').style.display = 'block';

        const wsUrl = `ws://${window.location.hostname}:8080/WSChatServer-1.0-SNAPSHOT/ws/${roomCode}`;
        websocket = new WebSocket(wsUrl);

        websocket.addEventListener('open', function (event) {
            console.log('Connected to the room:', roomCode);
            websocket.send(JSON.stringify({type: 'username', username: username, text: "has joined the chat room."}));
            fetchRoomList(); // Fetch the room list after the WebSocket is opened
        });

        // Listen for messages from the server
        websocket.addEventListener('message', function (event) {
            displayMessage(event.data);
        });

        // Handle WebSocket errors
        websocket.addEventListener('error', function (event) {
            console.error('WebSocket error:', event);
        });
    }
}

// Function to leave the current room
function leaveRoom() {
    if (websocket !== null) {
        websocket.close(); // Close the WebSocket connection
        websocket = null;
    }
    currentRoom = null;
    document.getElementById('room-id').textContent = '';
    document.getElementById('chat-room').style.display = 'none';
    document.getElementById('room-list').style.display = 'block'; // Show the room list
    fetchRoomList(); // Refresh the room list
}

function sendMessage() {
    const messageInput = document.getElementById('chat-input');
    const message = messageInput.value.trim();
    if (message && websocket && websocket.readyState === WebSocket.OPEN) {
        websocket.send(JSON.stringify({username: username, text: message}));
        messageInput.value = ''; // Clear the input after sending
    }
}

function displayMessage(data) {
    console.log('Raw message data:', data);  // Log the raw data for debugging
    const chatMessages = document.getElementById('chat-messages');
    let messageData;

    try {
        messageData = JSON.parse(data);  // Attempt to parse the incoming message data
    } catch (error) {
        console.error('Error parsing message data:', error);
        // Handle parsing error, e.g., by ignoring this message or showing an error
        return;
    }

    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message');

    if (messageData.username === username) {
        messageDiv.classList.add('from-me');
    } else {
        messageDiv.classList.add('from-them');
    }

    const messageParagraph = document.createElement('p');
    messageParagraph.textContent = messageData.text;
    messageDiv.appendChild(messageParagraph);

    // Create a span element for the timestamp
    const timestampSpan = document.createElement('span');
    timestampSpan.classList.add('timestamp');
    timestampSpan.textContent = new Date(messageData.time).toLocaleTimeString();

    // Append the timestamp span to the message div
    messageDiv.appendChild(timestampSpan);
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight; // Auto scroll to the latest message
}

window.addEventListener('beforeunload', function() {
    if (websocket) {
        websocket.close();
    }
});



