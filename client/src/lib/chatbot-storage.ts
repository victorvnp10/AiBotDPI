import type { Chatbot, Conversation, Message } from "@shared/schema";

const CHATBOTS_KEY = "chatbots";
const CONVERSATIONS_KEY = "conversations";
const MESSAGES_KEY = "messages";

// Chatbot storage
export function saveChatbotsToStorage(chatbots: Chatbot[]): void {
  localStorage.setItem(CHATBOTS_KEY, JSON.stringify(chatbots));
}

export function getChatbotsFromStorage(): Chatbot[] {
  const stored = localStorage.getItem(CHATBOTS_KEY);
  return stored ? JSON.parse(stored) : [];
}

// Conversation storage
export function saveConversationsToStorage(conversations: Conversation[]): void {
  localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
}

export function getConversationsFromStorage(): Conversation[] {
  const stored = localStorage.getItem(CONVERSATIONS_KEY);
  return stored ? JSON.parse(stored) : [];
}

export function getConversationsByBotId(chatbotId: string): Conversation[] {
  return getConversationsFromStorage().filter(conv => conv.chatbotId === chatbotId);
}

// Message storage
export function saveMessagesToStorage(messages: Message[]): void {
  localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
}

export function getMessagesFromStorage(): Message[] {
  const stored = localStorage.getItem(MESSAGES_KEY);
  return stored ? JSON.parse(stored) : [];
}

export function getMessagesByConversationId(conversationId: string): Message[] {
  return getMessagesFromStorage().filter(msg => msg.conversationId === conversationId);
}

// Utility functions
export function generateChatTitle(firstMessage: string): string {
  const words = firstMessage.split(' ').slice(0, 5);
  return words.join(' ') + (firstMessage.split(' ').length > 5 ? '...' : '');
}

export function getLastUsedTime(chatbotId: string): string {
  const conversations = getConversationsByBotId(chatbotId);
  if (conversations.length === 0) return "Nunca usado";

  const lastConversation = conversations.sort((a, b) => 
    new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  )[0];

  const lastUsed = new Date(lastConversation.updatedAt);
  const now = new Date();
  const diffMs = now.getTime() - lastUsed.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffHours < 1) return "Usado agora";
  if (diffHours < 24) return `Usado há ${diffHours}h`;
  if (diffDays === 1) return "Usado há 1 dia";
  return `Usado há ${diffDays} dias`;
}

export function formatDate(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Hoje";
  if (diffDays === 1) return "Ontem";
  if (diffDays < 7) return `${diffDays} dias`;
  
  return d.toLocaleDateString('pt-BR', { 
    day: '2-digit', 
    month: '2-digit',
    year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
  });
}
