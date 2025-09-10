import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Conversation, Message, InsertConversation, InsertMessage } from "@shared/schema";
import { sendChatMessage, type ChatCompletionRequest } from "@/lib/openai";
import { useToast } from "@/hooks/use-toast";

export function useConversations(chatbotId: string) {
  return useQuery<Conversation[]>({
    queryKey: ["/api/chatbots", chatbotId, "conversations"],
    enabled: !!chatbotId,
  });
}

export function useMessages(conversationId: string) {
  return useQuery<Message[]>({
    queryKey: ["/api/conversations", conversationId, "messages"],
    enabled: !!conversationId,
  });
}

export function useCreateConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: InsertConversation) => {
      const response = await apiRequest("POST", "/api/conversations", data);
      return response.json();
    },
    onSuccess: (newConversation) => {
      queryClient.invalidateQueries({ 
        queryKey: ["/api/chatbots", newConversation.chatbotId, "conversations"] 
      });
    },
  });
}

export function useCreateMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: InsertMessage) => {
      const response = await apiRequest("POST", "/api/messages", data);
      return response.json();
    },
    onSuccess: (newMessage) => {
      queryClient.invalidateQueries({ 
        queryKey: ["/api/conversations", newMessage.conversationId, "messages"] 
      });
    },
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: sendChatMessage,
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao enviar mensagem. Tente novamente.",
        variant: "destructive",
      });
    },
  });
}

export function useChat(chatbotId: string, conversationId?: string) {
  const conversations = useConversations(chatbotId);
  const messages = useMessages(conversationId || "");
  const createConversation = useCreateConversation();
  const createMessage = useCreateMessage();
  const sendMessage = useSendMessage();

  const sendChatMessage = async (content: string, attachments?: Array<{ type: string; url: string; name: string; content?: string }>) => {
    try {
      let currentConversationId = conversationId;

      // Create conversation if it doesn't exist
      if (!currentConversationId) {
        const title = content.length > 50 ? content.substring(0, 50) + "..." : content;
        const newConversation = await createConversation.mutateAsync({
          chatbotId,
          title,
        });
        currentConversationId = newConversation.id;
      }

      // Create user message
      await createMessage.mutateAsync({
        conversationId: currentConversationId!,
        role: "user",
        content,
        attachments,
      });

      // Get all messages for context
      const allMessages = messages.data || [];
      const chatMessages = allMessages.map(msg => ({
        role: msg.role as "user" | "assistant",
        content: msg.content,
        attachments: msg.attachments || undefined,
      }));

      // Prepare user message with attachments for OpenAI
      const userMessage: any = { role: "user" };
      
      if (attachments && attachments.length > 0) {
        // If there are attachments, create structured content
        const messageContent = [];
        
        // Add text content if exists
        if (content.trim()) {
          messageContent.push({
            type: "text",
            text: content
          });
        }
        
        // Add images and PDFs as multimodal content  
        for (const attachment of attachments) {
          if (attachment.type.startsWith('image/') && attachment.content) {
            // Images use image_url type
            messageContent.push({
              type: "image_url",
              image_url: {
                url: attachment.content,
                detail: "high"
              }
            });
          } else if (attachment.type === 'application/pdf') {
            // For PDFs, always try to process regardless of inline content
            try {
              // Extract objectId from attachment URL
              const urlParts = attachment.url ? attachment.url.split('/') : [];
              const objectId = urlParts[urlParts.length - 1];
              
              if (objectId) {
                // Get PDF data from our enhanced endpoint
                const response = await apiRequest("GET", `/api/objects/${objectId}/text`);
                const pdfResponse = await response.json();
                
                // Always use text content for PDF processing (Chat Completions API compatible)
                const pdfContent = pdfResponse.fallbackText || attachment.content || '[Conteúdo não disponível]';
                const pdfText = `\n\n=== DOCUMENTO PDF: ${attachment.name} ===\n${pdfContent}\n=== FIM DO DOCUMENTO ===\n`;
                
                if (content.trim()) {
                  messageContent[0].text += pdfText;
                } else {
                  messageContent.push({
                    type: "text",
                    text: `Analisando documento PDF "${attachment.name}":${pdfText}`
                  });
                }
              } else {
                // Fallback for older attachments
                const pdfContent = attachment.content || '[PDF anexado - processamento limitado]';
                const pdfText = `\n\n=== DOCUMENTO PDF: ${attachment.name} ===\n${pdfContent}\n=== FIM DO DOCUMENTO ===\n`;
                
                if (content.trim()) {
                  messageContent[0].text += pdfText;
                } else {
                  messageContent.push({
                    type: "text",
                    text: `Analisando documento PDF "${attachment.name}":${pdfText}`
                  });
                }
              }
            } catch (error) {
              console.error("Error processing PDF:", error);
              // Fallback to basic content
              const pdfContent = attachment.content || '[Erro ao processar PDF - conteúdo não disponível]';
              const pdfText = `\n\n=== DOCUMENTO PDF: ${attachment.name} ===\n${pdfContent}\n=== FIM DO DOCUMENTO ===\n`;
              
              if (content.trim()) {
                messageContent[0].text += pdfText;
              } else {
                messageContent.push({
                  type: "text",
                  text: `Documento PDF "${attachment.name}" anexado:${pdfText}`
                });
              }
            }
          } else {
            // For other files, add as text description
            if (content.trim()) {
              messageContent[0].text += `\n\n[Arquivo anexado: ${attachment.name}]`;
            } else {
              messageContent.push({
                type: "text",
                text: `[Arquivo anexado: ${attachment.name}]`
              });
            }
          }
        }
        
        userMessage.content = messageContent;
      } else {
        userMessage.content = content;
      }

      // Add the new user message to context
      chatMessages.push(userMessage);

      // Check for vision content (images only - PDFs are processed as text)
      const hasVisionContent = attachments?.some(a => a.type.startsWith('image/')) || false;
      
      // Send to OpenAI
      const response = await sendMessage.mutateAsync({
        messages: chatMessages,
        chatbotId,
        hasVisionContent,
      });

      // Create assistant message
      await createMessage.mutateAsync({
        conversationId: currentConversationId!,
        role: "assistant",
        content: response.message,
      });

      return currentConversationId;
    } catch (error) {
      console.error("Error sending message:", error);
      throw error;
    }
  };

  return {
    conversations: conversations.data || [],
    messages: messages.data || [],
    isLoadingConversations: conversations.isLoading,
    isLoadingMessages: messages.isLoading,
    sendMessage: sendChatMessage,
    isSending: sendMessage.isPending || createMessage.isPending || createConversation.isPending,
  };
}
