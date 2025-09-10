import { type User, type InsertUser, type Chatbot, type InsertChatbot, type Conversation, type InsertConversation, type Message, type InsertMessage, type Activity, type InsertActivity } from "@shared/schema";
import { randomUUID } from "crypto";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Chatbot methods
  getChatbots(): Promise<Chatbot[]>;
  getChatbot(id: string): Promise<Chatbot | undefined>;
  createChatbot(chatbot: InsertChatbot): Promise<Chatbot>;
  updateChatbot(id: string, updates: Partial<InsertChatbot>): Promise<Chatbot>;
  deleteChatbot(id: string): Promise<void>;
  
  // Conversation methods
  getConversations(chatbotId: string): Promise<Conversation[]>;
  getConversation(id: string): Promise<Conversation | undefined>;
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  updateConversation(id: string, updates: Partial<InsertConversation>): Promise<Conversation>;
  deleteConversation(id: string): Promise<void>;
  
  // Message methods
  getMessages(conversationId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  
  // Activity methods
  getActivities(): Promise<Activity[]>;
  createActivity(activity: InsertActivity): Promise<Activity>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private chatbots: Map<string, Chatbot>;
  private conversations: Map<string, Conversation>;
  private messages: Map<string, Message>;
  private activities: Map<string, Activity>;

  constructor() {
    this.users = new Map();
    this.chatbots = new Map();
    this.conversations = new Map();
    this.messages = new Map();
    this.activities = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getChatbots(): Promise<Chatbot[]> {
    return Array.from(this.chatbots.values()).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getChatbot(id: string): Promise<Chatbot | undefined> {
    return this.chatbots.get(id);
  }

  async createChatbot(insertChatbot: InsertChatbot): Promise<Chatbot> {
    const id = randomUUID();
    const now = new Date();
    const chatbot: Chatbot = { 
      ...insertChatbot,
      model: insertChatbot.model || "gpt-5",
      category: insertChatbot.category || null,
      isActive: insertChatbot.isActive ?? true,
      id, 
      createdAt: now,
      updatedAt: now
    };
    this.chatbots.set(id, chatbot);
    return chatbot;
  }

  async updateChatbot(id: string, updates: Partial<InsertChatbot>): Promise<Chatbot> {
    const existing = this.chatbots.get(id);
    if (!existing) {
      throw new Error(`Chatbot with id ${id} not found`);
    }
    
    const updated: Chatbot = {
      ...existing,
      ...updates,
      updatedAt: new Date()
    };
    this.chatbots.set(id, updated);
    return updated;
  }

  async deleteChatbot(id: string): Promise<void> {
    // Delete associated conversations and messages
    const conversations = Array.from(this.conversations.values()).filter(c => c.chatbotId === id);
    for (const conv of conversations) {
      await this.deleteConversation(conv.id);
    }
    
    this.chatbots.delete(id);
  }

  async getConversations(chatbotId: string): Promise<Conversation[]> {
    return Array.from(this.conversations.values())
      .filter(c => c.chatbotId === chatbotId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  async getConversation(id: string): Promise<Conversation | undefined> {
    return this.conversations.get(id);
  }

  async createConversation(insertConversation: InsertConversation): Promise<Conversation> {
    const id = randomUUID();
    const now = new Date();
    const conversation: Conversation = {
      ...insertConversation,
      id,
      createdAt: now,
      updatedAt: now
    };
    this.conversations.set(id, conversation);
    return conversation;
  }

  async updateConversation(id: string, updates: Partial<InsertConversation>): Promise<Conversation> {
    const existing = this.conversations.get(id);
    if (!existing) {
      throw new Error(`Conversation with id ${id} not found`);
    }
    
    const updated: Conversation = {
      ...existing,
      ...updates,
      updatedAt: new Date()
    };
    this.conversations.set(id, updated);
    return updated;
  }

  async deleteConversation(id: string): Promise<void> {
    // Delete associated messages
    const messages = Array.from(this.messages.values()).filter(m => m.conversationId === id);
    for (const msg of messages) {
      this.messages.delete(msg.id);
    }
    
    this.conversations.delete(id);
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(m => m.conversationId === conversationId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      ...insertMessage,
      attachments: insertMessage.attachments ? [...insertMessage.attachments] : null,
      id,
      createdAt: new Date()
    };
    this.messages.set(id, message);
    return message;
  }

  async getActivities(): Promise<Activity[]> {
    return Array.from(this.activities.values()).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async createActivity(insertActivity: InsertActivity): Promise<Activity> {
    const id = randomUUID();
    const activity: Activity = {
      ...insertActivity,
      conversationId: insertActivity.conversationId || null,
      metadata: insertActivity.metadata || null,
      id,
      createdAt: new Date()
    };
    this.activities.set(id, activity);
    return activity;
  }
}

export const storage = new MemStorage();
