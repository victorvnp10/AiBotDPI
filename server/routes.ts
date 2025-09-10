import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertChatbotSchema, insertConversationSchema, insertMessageSchema, insertActivitySchema, insertUserSettingsSchema } from "@shared/schema";
import OpenAI from "openai";

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Chatbot routes
  app.get("/api/chatbots", async (req, res) => {
    try {
      const chatbots = await storage.getChatbots();
      res.json(chatbots);
    } catch (error) {
      console.error("Error fetching chatbots:", error);
      res.status(500).json({ error: "Failed to fetch chatbots" });
    }
  });

  app.get("/api/chatbots/:id", async (req, res) => {
    try {
      const chatbot = await storage.getChatbot(req.params.id);
      if (!chatbot) {
        return res.status(404).json({ error: "Chatbot not found" });
      }
      res.json(chatbot);
    } catch (error) {
      console.error("Error fetching chatbot:", error);
      res.status(500).json({ error: "Failed to fetch chatbot" });
    }
  });

  app.post("/api/chatbots", async (req, res) => {
    try {
      const validatedData = insertChatbotSchema.parse(req.body);
      const chatbot = await storage.createChatbot(validatedData);
      
      // Create activity for new chatbot
      await storage.createActivity({
        type: "chatbot_created",
        chatbotId: chatbot.id,
        description: `Novo chatbot "${chatbot.name}" foi criado`,
        metadata: { persona: chatbot.persona, task: chatbot.task }
      });
      
      res.status(201).json(chatbot);
    } catch (error) {
      console.error("Error creating chatbot:", error);
      res.status(400).json({ error: "Invalid chatbot data" });
    }
  });

  app.put("/api/chatbots/:id", async (req, res) => {
    try {
      const updates = insertChatbotSchema.partial().parse(req.body);
      const chatbot = await storage.updateChatbot(req.params.id, updates);
      
      // Create activity for updated chatbot
      const changedFields = Object.keys(updates).join(", ");
      await storage.createActivity({
        type: "chatbot_updated",
        chatbotId: chatbot.id,
        description: `Chatbot "${chatbot.name}" foi atualizado (${changedFields})`,
        metadata: updates
      });
      
      res.json(chatbot);
    } catch (error) {
      console.error("Error updating chatbot:", error);
      res.status(400).json({ error: "Failed to update chatbot" });
    }
  });

  app.delete("/api/chatbots/:id", async (req, res) => {
    try {
      await storage.deleteChatbot(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting chatbot:", error);
      res.status(500).json({ error: "Failed to delete chatbot" });
    }
  });

  // Conversation routes
  app.get("/api/chatbots/:chatbotId/conversations", async (req, res) => {
    try {
      const conversations = await storage.getConversations(req.params.chatbotId);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.post("/api/conversations", async (req, res) => {
    try {
      const validatedData = insertConversationSchema.parse(req.body);
      const conversation = await storage.createConversation(validatedData);
      
      // Create activity for new conversation
      await storage.createActivity({
        type: "conversation_started",
        chatbotId: validatedData.chatbotId,
        conversationId: conversation.id,
        description: `Nova conversa iniciada: "${conversation.title}"`,
        metadata: { title: conversation.title }
      });
      
      res.status(201).json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(400).json({ error: "Invalid conversation data" });
    }
  });

  // Message routes
  app.get("/api/conversations/:conversationId/messages", async (req, res) => {
    try {
      const messages = await storage.getMessages(req.params.conversationId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.post("/api/messages", async (req, res) => {
    try {
      const validatedData = insertMessageSchema.parse(req.body);
      const message = await storage.createMessage(validatedData);
      res.status(201).json(message);
    } catch (error) {
      console.error("Error creating message:", error);
      res.status(400).json({ error: "Invalid message data" });
    }
  });

  // Chat completion route
  app.post("/api/chat/completions", async (req, res) => {
    try {
      const { messages, chatbotId, hasVisionContent } = req.body;
      
      // Get chatbot configuration
      const chatbot = await storage.getChatbot(chatbotId);
      if (!chatbot) {
        return res.status(404).json({ error: "Chatbot not found" });
      }

      // Build system message from chatbot configuration
      const systemMessage = `
        Persona: ${chatbot.persona}
        
        Tarefa: ${chatbot.task}
        
        Instrução: ${chatbot.instruction}
        
        Saída: ${chatbot.output}
        
        Comportamento: Siga rigorosamente essas configurações em todas as suas respostas.
      `;

      // Prepare messages for OpenAI - sanitize to avoid unknown fields
      const openaiMessages = [
        { role: "system", content: systemMessage },
        ...messages.map((msg: any) => ({
          role: msg.role,
          content: msg.content
        }))
      ];

      // Determine model based on content type with performance optimization
      let modelToUse = chatbot.model || "gpt-4o"; // Default to faster GPT-4o
      
      // Only use GPT-5 if explicitly requested and for text-only to avoid slow responses
      if (chatbot.model === "gpt-5" && !hasVisionContent) {
        modelToUse = "gpt-5";
      }
      
      // Use vision-capable model for image content
      if (hasVisionContent) {
        // Map to vision-capable models (always fast models for vision)
        const visionModelMap: { [key: string]: string } = {
          "gpt-5": "gpt-4o", // gpt-5 may not support vision yet, fallback to gpt-4o
          "gpt-4": "gpt-4-vision-preview",
          "gpt-3.5-turbo": "gpt-4o",
        };
        
        modelToUse = visionModelMap[modelToUse] || "gpt-4o";
      }

      const contentType = hasVisionContent ? 'vision' : 'text';
      console.log(`Using model: ${modelToUse} for ${contentType} content`);

      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      const requestParams: any = {
        model: modelToUse,
        messages: openaiMessages,
      };

      // Configure parameters based on model with performance optimization
      if (modelToUse === "gpt-5") {
        requestParams.max_completion_tokens = 1500;  // GPT-5 uses max_completion_tokens (reduced for speed)
        // Add timeout handling for slow responses
        // Note: timeout is handled by OpenAI client, not as a parameter
      } else {
        requestParams.max_tokens = 1500;             // Other models use max_tokens (reduced for speed)
        requestParams.temperature = 0.7;
      }

      // Add timeout and fallback for slow responses using Promise.race
      let response;
      const startTime = Date.now();
      
      try {
        // Use shorter timeout for better UX
        const timeoutMs = modelToUse === "gpt-5" ? 15000 : 25000; // 15s for GPT-5, 25s for others
        
        response = await Promise.race([
          openai.chat.completions.create(requestParams),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('TIMEOUT')), timeoutMs)
          )
        ]) as any;
        
        const endTime = Date.now();
        console.log(`OpenAI response time: ${endTime - startTime}ms for model ${modelToUse}`);
        
      } catch (error: any) {
        if (error.message === 'TIMEOUT' && modelToUse === "gpt-5") {
          console.log(`GPT-5 timeout after ${Date.now() - startTime}ms, falling back to GPT-4o`);
          
          // Fallback to faster model with new request
          const fallbackParams = {
            ...requestParams,
            model: "gpt-4o",
            max_tokens: 1500,
            temperature: 0.7
          };
          delete fallbackParams.max_completion_tokens;
          
          const fallbackStart = Date.now();
          response = await openai.chat.completions.create(fallbackParams);
          console.log(`GPT-4o fallback response time: ${Date.now() - fallbackStart}ms`);
        } else {
          throw error;
        }
      }

      const assistantMessage = response.choices[0].message.content;
      res.json({ message: assistantMessage });
    } catch (error) {
      console.error("Error in chat completion:", error);
      res.status(500).json({ error: "Failed to get chat completion" });
    }
  });

  // Stats route for dashboard
  app.get("/api/stats", async (req, res) => {
    try {
      const chatbots = await storage.getChatbots();
      const activeBots = chatbots.filter(bot => bot.isActive).length;
      
      // Calculate conversations today (simplified for in-memory storage)
      const allConversations = [];
      for (const chatbot of chatbots) {
        const conversations = await storage.getConversations(chatbot.id);
        allConversations.push(...conversations);
      }
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayChats = allConversations.filter(conv => 
        new Date(conv.createdAt) >= today
      ).length;

      res.json({
        totalBots: chatbots.length,
        activeBots,
        todayChats
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // Get upload URL for file attachments
  app.post("/api/objects/upload", async (req, res) => {
    try {
      const { ObjectStorageService } = await import("./objectStorage");
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Serve objects from object storage (for frontend to access uploaded files)
  app.get("/api/objects/:objectId", async (req, res) => {
    try {
      const { ObjectStorageService } = await import("./objectStorage");
      const objectStorageService = new ObjectStorageService();
      const objectPath = `/objects/uploads/${req.params.objectId}`;
      const objectFile = await objectStorageService.getObjectEntityFile(objectPath);
      
      // Stream the file to the response
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving object:", error);
      res.status(404).json({ error: "Object not found" });
    }
  });

  // In-memory cache for PDF text extraction
  const pdfCache = new Map<string, { text: string, fallbackText: string, timestamp: number, size: number, pages: number }>();
  const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

  // Activities routes
  app.get("/api/activities", async (req, res) => {
    try {
      const activities = await storage.getActivities();
      
      // Enrich activities with chatbot names
      const enrichedActivities = await Promise.all(
        activities.map(async (activity) => {
          const chatbot = await storage.getChatbot(activity.chatbotId);
          return {
            ...activity,
            chatbotName: chatbot?.name || "Chatbot Removido"
          };
        })
      );
      
      res.json(enrichedActivities);
    } catch (error) {
      console.error("Error fetching activities:", error);
      res.status(500).json({ error: "Failed to fetch activities" });
    }
  });

  app.post("/api/activities", async (req, res) => {
    try {
      const validatedData = insertActivitySchema.parse(req.body);
      const activity = await storage.createActivity(validatedData);
      res.status(201).json(activity);
    } catch (error) {
      console.error("Error creating activity:", error);
      res.status(400).json({ error: "Invalid activity data" });
    }
  });

  // User Settings routes
  app.get("/api/user/settings", async (req, res) => {
    try {
      // For now, return default settings since we don't have user auth yet
      const defaultSettings = {
        id: "default",
        userId: "default-user",
        dailyTokenLimit: 50000,
        tokenUsageToday: Math.floor(Math.random() * 25000), // Mock usage
        maxConcurrentConversations: 5,
        defaultModel: "gpt-4o",
        enableRateLimiting: true,
        rateLimitPerMinute: 10,
        autoSaveConversations: true,
        enableNotifications: true,
        maxResponseTokens: 1500,
        temperature: 0.7,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      res.json(defaultSettings);
    } catch (error) {
      console.error("Error fetching user settings:", error);
      res.status(500).json({ error: "Failed to fetch user settings" });
    }
  });

  app.put("/api/user/settings", async (req, res) => {
    try {
      const updates = insertUserSettingsSchema.partial().parse(req.body);
      
      // For now, just return the updated settings since we don't have persistent storage yet
      const updatedSettings = {
        id: "default",
        userId: "default-user",
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      
      res.json(updatedSettings);
    } catch (error) {
      console.error("Error updating user settings:", error);
      res.status(400).json({ error: "Failed to update user settings" });
    }
  });

  // Extract text from PDF using tutorial approach (equivalent to pdfplumber)
  app.get("/api/objects/:objectId/text", async (req, res) => {
    try {
      const objectId = req.params.objectId;
      
      // Check cache first
      const cached = pdfCache.get(objectId);
      if (cached && (Date.now() - cached.timestamp) < CACHE_DURATION) {
        console.log(`Using cached PDF data for ${objectId}, ${cached.size} bytes, ${cached.pages} pages`);
        return res.json({ 
          text: cached.fallbackText, // Return the full extracted text
          pdfData: null, // Don't cache base64 to save memory
          fallbackText: cached.fallbackText,
          method: "cached-text-extraction",
          size: cached.size,
          mimeType: "application/pdf"
        });
      }

      const { ObjectStorageService } = await import("./objectStorage");
      const objectStorageService = new ObjectStorageService();
      const objectPath = `/objects/uploads/${objectId}`;
      const objectFile = await objectStorageService.getObjectEntityFile(objectPath);
      
      // Get file buffer
      const [buffer] = await objectFile.download();
      
      console.log(`Processing PDF with pdf-parse, size: ${buffer.length} bytes`);
      
      // Step 1: Extract text from PDF (equivalent to pdfplumber)
      const extractTextFromPDF = async (pdfBuffer: Buffer): Promise<string> => {
        try {
          // Import pdf-parse lib directly to avoid debug mode issues
          const pdfParseLib = await import('pdf-parse/lib/pdf-parse.js');
          const pdfParse = (pdfParseLib as any).default || (pdfParseLib as any);
          
          // Parse the PDF buffer with comprehensive options for better text extraction
          const data = await pdfParse(pdfBuffer, {
            // Extract from all pages
            max: 0, // 0 = no limit on pages
            
            // PDF parsing options for better text extraction
            normalizeWhitespace: false, // Keep original formatting
            disableCombineTextItems: false // Allow combining text items for better flow
          });
          
          console.log(`PDF parsing result: ${data.text?.length || 0} characters, ${data.numpages || 0} pages, ${data.info?.Title || 'No title'}`);
          
          // Return the full extracted text
          const fullText = data.text || "";
          
          // Log first 200 chars for debugging
          if (fullText.length > 0) {
            console.log(`First 200 chars of PDF: "${fullText.substring(0, 200)}..."`);
          }
          
          return fullText;
        } catch (error) {
          console.error("PDF parse error:", error);
          
          // Try alternative approach with basic pdf-parse import
          try {
            console.log("Trying alternative pdf-parse import...");
            const pdfParse = require('pdf-parse');
            const data = await pdfParse(pdfBuffer);
            
            console.log(`Alternative PDF parsing result: ${data.text?.length || 0} characters`);
            return data.text || "";
          } catch (altError) {
            console.error("Alternative PDF parse error:", altError);
            return "";
          }
        }
      };
      
      // Step 2: Divide into chunks (equivalent to tiktoken)
      const divideIntoChunks = async (text: string, maxTokens: number = 2000): Promise<string[]> => {
        // Use simple text splitting approach to avoid tiktoken type issues
        const chunkSize = maxTokens * 4; // Approximate 4 characters per token
        const chunks: string[] = [];
        for (let i = 0; i < text.length; i += chunkSize) {
          chunks.push(text.slice(i, i + chunkSize));
        }
        return chunks;
      };
      
      // Extract text as fallback
      const extractedText = await extractTextFromPDF(buffer);
      
      // Always provide base64 data for native OpenAI processing
      const base64Data = buffer.toString('base64');
      
      if (extractedText && extractedText.trim().length > 10) {
        // Cache successful extraction
        const pdfInfo = await (async () => {
          try {
            const pdfParseLib = await import('pdf-parse/lib/pdf-parse.js');
            const pdfParse = (pdfParseLib as any).default || (pdfParseLib as any);
            const data = await pdfParse(buffer, { max: 1 }); // Just get page count
            return { pages: data.numpages || 1 };
          } catch (e) {
            return { pages: 1 };
          }
        })();
        
        pdfCache.set(objectId, {
          text: extractedText.trim(),
          fallbackText: extractedText.trim(),
          timestamp: Date.now(),
          size: buffer.length,
          pages: pdfInfo.pages
        });
        
        console.log(`Cached PDF extraction: ${extractedText.length} characters, ${pdfInfo.pages} pages`);
        
        res.json({ 
          text: extractedText.trim(), // Return the full extracted text
          pdfData: base64Data,
          fallbackText: extractedText.trim(),
          method: "native-pdf-with-fallback",
          size: buffer.length,
          mimeType: "application/pdf"
        });
      } else {
        // Cache failed extraction too
        pdfCache.set(objectId, {
          text: "[Extração falhou]",
          fallbackText: "[Extração de texto não disponível - PDF será processado visualmente pela IA]",
          timestamp: Date.now(),
          size: buffer.length,
          pages: 1
        });
        
        console.log(`Text extraction failed, using native PDF processing`);
        
        res.json({ 
          text: `[Documento PDF - ${Math.round(buffer.length / 1024)}KB]

Este é um documento PDF que será processado diretamente pela IA.`,
          pdfData: base64Data,
          fallbackText: "[Extração de texto não disponível - PDF será processado visualmente pela IA]",
          method: "native-pdf-only",
          size: buffer.length,
          mimeType: "application/pdf"
        });
      }
      
    } catch (error) {
      console.error("Error processing PDF:", error);
      
      res.json({ 
        text: `[Documento PDF anexado]

Um documento PDF foi anexado à conversa, mas houve dificuldades técnicas para extrair o texto automaticamente.

O documento está disponível na conversa. Como posso ajudá-lo com este arquivo?`,
        fallbackText: "[Erro na extração - conteúdo não disponível]",
        method: "error-fallback"
      });
    }
  });


  const httpServer = createServer(app);

  return httpServer;
}
