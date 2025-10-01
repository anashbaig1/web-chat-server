package com.example.webchatserver;

import jakarta.websocket.Session;
import org.json.JSONObject;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class ChatRoom {
    private String code;
    private Map<String, Session> userSessions = new ConcurrentHashMap<>();
    private Map<String, String> usernames = new ConcurrentHashMap<>();
    private Runnable onEmptyCallback;

    public ChatRoom(String code, Runnable onEmptyCallback) {
        this.code = code;
        this.onEmptyCallback = onEmptyCallback;
    }

    public void addUser(String userID, Session session, String username) {
        userSessions.put(userID, session);
        usernames.put(userID, username);
        broadcastMessage("Server", username + " has joined the chat room.");
    }

    public void removeUser(String userID) {
        userSessions.remove(userID);
        String username = usernames.remove(userID);
        if (username != null) {
            broadcastMessage("Server", username + " has left the chat room.");
        }
        if (userSessions.isEmpty() && onEmptyCallback != null) {
            onEmptyCallback.run();
        }
    }

    public String getUsername(String userID) {
        return usernames.get(userID);
    }

    public void broadcastMessage(String sender, String message) {
        JSONObject jsonMessage = new JSONObject();
        jsonMessage.put("username", sender);
        jsonMessage.put("text", message);
        // Add the current time in milliseconds since it will be easier to parse in JavaScript
        jsonMessage.put("time", System.currentTimeMillis());
        String jsonMessageString = jsonMessage.toString();

        userSessions.values().forEach(session -> {
            try {
                session.getBasicRemote().sendText(jsonMessageString);
            } catch (IOException e) {
                e.printStackTrace();
            }
        });
    }
}
