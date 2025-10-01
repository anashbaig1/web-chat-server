package com.example.webchatserver;

import jakarta.websocket.*;
import jakarta.websocket.server.PathParam;
import jakarta.websocket.server.ServerEndpoint;
import org.json.JSONObject;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@ServerEndpoint(value = "/ws/{roomID}")
public class ChatServer {
    private static final Map<String, ChatRoom> chatRooms = new ConcurrentHashMap<>();

    @OnOpen
    public void open(@PathParam("roomID") String roomID, Session session) {
        chatRooms.computeIfAbsent(roomID, id -> new ChatRoom(id, () -> {
            System.out.println("Room " + id + " is now empty.");
            ChatServlet.rooms.remove(id);
        }));
    }

    @OnMessage
    public void handleMessage(String message, @PathParam("roomID") String roomID, Session session) {
        JSONObject jsonMessage = new JSONObject(message);
        ChatRoom room = chatRooms.get(roomID);

        if (room != null && jsonMessage.has("type") && "username".equals(jsonMessage.getString("type"))) {
            // If it's a username message, add the user but do not broadcast
            String username = jsonMessage.getString("username");
            room.addUser(session.getId(), session, username);
        } else if(room != null) {
            // For all other messages, broadcast normally
            String username = room.getUsername(session.getId());
            room.broadcastMessage(username, jsonMessage.getString("text"));
        }
    }

    @OnClose
    public void close(@PathParam("roomID") String roomID, Session session) {
        ChatRoom room = chatRooms.get(roomID);
        if (room != null) {
            room.removeUser(session.getId());
        }
    }

    @OnError
    public void onError(Session session, Throwable throwable) {
        System.err.println("Error in WebSocket connection: " + throwable.getMessage());
        throwable.printStackTrace();
    }
}