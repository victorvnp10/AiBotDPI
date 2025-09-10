import { useState, useRef, useEffect } from "react";
import { ArrowLeft, Send, Plus, Paperclip, Bot, Share, Download, MoreVertical } from "lucide-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ObjectUploader } from "@/components/ObjectUploader";
import { useChatbot } from "@/hooks/use-chatbots";
import { useChat } from "@/hooks/use-chat";
import { formatDate } from "@/lib/chatbot-storage";
import { getFileType, formatFileSize } from "@/lib/openai";

interface ChatInterfaceProps {
  chatbotId: string;
  conversationId?: string;
}

export function ChatInterface({ chatbotId, conversationId }: ChatInterfaceProps) {
  const [message, setMessage] = useState("");
  const [selectedConversationId, setSelectedConversationId] = useState(conversationId);
  const [attachments, setAttachments] = useState<Array<{ name: string; type: string; url: string; content?: string }>>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: chatbot } = useChatbot(chatbotId);
  const { conversations, messages, sendMessage, isSending } = useChat(chatbotId, selectedConversationId);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + "px";
    }
  }, [message]);

  const handleSendMessage = async () => {
    if ((!message.trim() && attachments.length === 0) || isSending) return;

    const messageContent = message;
    const messageAttachments = [...attachments];
    setMessage("");
    setAttachments([]);

    try {
      const newConversationId = await sendMessage(messageContent, messageAttachments);
      if (!selectedConversationId) {
        setSelectedConversationId(newConversationId);
      }
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const startNewChat = () => {
    setSelectedConversationId(undefined);
    setMessage("");
    setAttachments([]);
  };

  const processFileContent = async (file: { name: string; type: string; url: string }): Promise<{ name: string; type: string; url: string; content?: string }> => {
    try {
      const objectId = file.url.split('/').pop()?.split('?')[0];
      if (!objectId) {
        throw new Error('Invalid object URL');
      }

      if (file.type.startsWith('image/')) {
        // Para imagens, baixar e converter para base64
        const response = await fetch(`/api/objects/${objectId}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch image: ${response.status}`);
        }
        
        // Get actual content type from response header
        const contentType = response.headers.get('content-type') || file.type;
        
        const arrayBuffer = await response.arrayBuffer();
        
        // Convert directly to base64 using browser's FileReader
        const blob = new Blob([arrayBuffer], { type: contentType });
        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
        
        console.log(`Processed image: ${file.name}, contentType: ${contentType}, size: ${arrayBuffer.byteLength} bytes`);
        
        return { ...file, content: base64 };
      } else if (file.type === 'application/pdf') {
        // Para PDFs, extrair texto seguindo o tutorial Python
        console.log(`Processing PDF: ${file.name}`);
        
        const response = await fetch(`/api/objects/${objectId}/text`);
        
        if (!response.ok) {
          throw new Error(`Failed to extract PDF text: ${response.status}`);
        }
        
        const { text } = await response.json();
        
        console.log(`Extracted PDF text: ${text.length} characters from ${file.name}`);
        
        return { ...file, content: text };
      } else {
        // Para outros tipos de arquivo
        return { ...file, content: `[Arquivo anexado: ${file.name}]` };
      }
    } catch (error) {
      console.error('Error processing file:', error);
      return { ...file, content: `[Erro ao processar arquivo: ${file.name}]` };
    }
  };

  const gradientColors = [
    "from-blue-500 to-purple-600",
    "from-green-500 to-emerald-600", 
    "from-orange-500 to-red-600",
    "from-purple-500 to-pink-600",
  ];

  const gradientIndex = chatbotId.charCodeAt(0) % gradientColors.length;
  const gradient = gradientColors[gradientIndex];

  if (!chatbot) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-foreground mb-2">Carregando...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-background">
      {/* Chat Sidebar */}
      <div className="w-80 bg-card border-r border-border flex flex-col">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back-to-dashboard">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <h2 className="text-lg font-semibold text-foreground truncate" data-testid="chatbot-title">
              {chatbot.name}
            </h2>
            <Button variant="ghost" size="icon">
              <MoreVertical className="w-5 h-5" />
            </Button>
          </div>
        </div>

        <div className="p-4 border-b border-border">
          <Button 
            onClick={startNewChat}
            className="w-full"
            disabled={isSending}
            data-testid="button-new-chat"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nova Conversa
          </Button>
        </div>

        <ScrollArea className="flex-1 p-4">
          <div className="space-y-2">
            {conversations.map((conversation) => (
              <div
                key={conversation.id}
                className={`p-3 rounded-lg cursor-pointer transition-colors ${
                  selectedConversationId === conversation.id 
                    ? "bg-muted" 
                    : "hover:bg-muted/50"
                }`}
                onClick={() => setSelectedConversationId(conversation.id)}
                data-testid={`conversation-${conversation.id}`}
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-foreground truncate">
                    {conversation.title}
                  </h4>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(conversation.updatedAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Chat Content */}
      <div className="flex-1 flex flex-col">
        <div className="p-4 border-b border-border bg-card">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={`w-10 h-10 bg-gradient-to-br ${gradient} rounded-lg flex items-center justify-center`}>
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">{chatbot.name}</h3>
                <p className="text-sm text-muted-foreground">Online • {chatbot.model}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="icon">
                <Share className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="icon">
                <Download className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <ScrollArea className="flex-1 p-6">
          <div className="space-y-4 max-w-4xl mx-auto">
            {/* Initial message if no conversation selected */}
            {!selectedConversationId && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start space-x-3"
              >
                <div className={`w-8 h-8 bg-gradient-to-br ${gradient} rounded-lg flex items-center justify-center flex-shrink-0`}>
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1">
                  <div className="bg-muted rounded-lg p-4 max-w-2xl">
                    <p className="text-foreground">{chatbot.initialMessage}</p>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Agora</p>
                </div>
              </motion.div>
            )}

            {/* Conversation messages */}
            <AnimatePresence>
              {messages.map((msg, index) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`flex items-start space-x-3 ${msg.role === "user" ? "justify-end" : ""}`}
                  data-testid={`message-${msg.role}-${index}`}
                >
                  {msg.role === "assistant" && (
                    <div className={`w-8 h-8 bg-gradient-to-br ${gradient} rounded-lg flex items-center justify-center flex-shrink-0`}>
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                  )}
                  
                  <div className={`flex-1 ${msg.role === "user" ? "flex justify-end" : ""}`}>
                    <div className={`rounded-lg p-4 max-w-2xl ${
                      msg.role === "user" 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-muted text-foreground"
                    }`}>
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      
                      {/* Attachments */}
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {msg.attachments.map((attachment, i) => (
                            <div key={i} className="flex items-center space-x-2 text-sm">
                              <Paperclip className="w-4 h-4" />
                              <span>{attachment.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2 text-right">
                      {new Date(msg.createdAt).toLocaleTimeString('pt-BR', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </p>
                  </div>

                  {msg.role === "user" && (
                    <div className="w-8 h-8 bg-secondary rounded-lg flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-medium text-secondary-foreground">U</span>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Loading indicator */}
            {isSending && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-start space-x-3"
              >
                <div className={`w-8 h-8 bg-gradient-to-br ${gradient} rounded-lg flex items-center justify-center flex-shrink-0`}>
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1">
                  <div className="bg-muted rounded-lg p-4 max-w-2xl">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse"></div>
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse" style={{ animationDelay: "0.2s" }}></div>
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse" style={{ animationDelay: "0.4s" }}></div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Chat Input */}
        <div className="border-t border-border bg-card p-4">
          <div className="max-w-4xl mx-auto">
            {/* Attachments Preview */}
            {attachments.length > 0 && (
              <div className="mb-3 p-3 bg-muted rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-foreground">Anexos ({attachments.length})</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setAttachments([])}
                    className="h-auto p-1 text-xs"
                  >
                    Limpar todos
                  </Button>
                </div>
                <div className="space-y-2">
                  {attachments.map((attachment, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-background rounded border">
                      <div className="flex items-center space-x-2 flex-1">
                        <Paperclip className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm text-foreground truncate">{attachment.name}</span>
                        <Badge variant="secondary" className="text-xs">
                          {attachment.type.startsWith('image/') ? 'Imagem' : 'Documento'}
                        </Badge>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setAttachments(prev => prev.filter((_, i) => i !== index))}
                        className="h-auto p-1"
                      >
                        <span className="text-xs">✕</span>
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <div className="flex items-end space-x-2">
              <div className="flex-1 relative">
                <Textarea
                  ref={textareaRef}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Digite sua mensagem..."
                  className="min-h-[44px] max-h-[120px] resize-none pr-12"
                  disabled={isSending}
                  data-testid="textarea-message-input"
                />
                <div className="absolute bottom-2 right-2">
                  <ObjectUploader
                    maxNumberOfFiles={5}
                    maxFileSize={10485760}
                    onGetUploadParameters={async () => {
                      const response = await fetch("/api/objects/upload", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                      });
                      const data = await response.json();
                      return {
                        method: "PUT" as const,
                        url: data.uploadURL,
                      };
                    }}
                    onComplete={async (result) => {
                      console.log("Files uploaded:", result);
                      
                      // Processar cada arquivo carregado
                      for (const file of result.successful) {
                        const processedFile = await processFileContent(file);
                        setAttachments(prev => [...prev, processedFile]);
                      }
                    }}
                    buttonClassName="hover:bg-muted rounded-lg p-1"
                  >
                    <Paperclip className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                  </ObjectUploader>
                </div>
              </div>
              <Button
                onClick={handleSendMessage}
                disabled={(!message.trim() && attachments.length === 0) || isSending}
                size="icon"
                className="h-11 w-11"
                data-testid="button-send-message"
              >
                <Send className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
