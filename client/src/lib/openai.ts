// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
export const OPENAI_MODELS = [
  { value: "gpt-5", label: "GPT-5", description: "Mais recente e poderoso" },
  { value: "gpt-4o", label: "GPT-4o", description: "Otimizado para chat" },
  { value: "gpt-4-turbo", label: "GPT-4 Turbo", description: "Rápido e eficiente" },
  { value: "gpt-4", label: "GPT-4", description: "Versão padrão" },
  { value: "gpt-3.5-turbo", label: "GPT-3.5 Turbo", description: "Econômico" },
];

export const DEFAULT_MODEL = "gpt-5";

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface ChatCompletionRequest {
  messages: Array<{
    role: "user" | "assistant" | "system";
    content: string | Array<{ type: string; text?: string; image_url?: { url: string; detail?: string } }>;
    attachments?: Array<{ type: string; url: string; name: string; content?: string }>;
  }>;
  chatbotId: string;
  hasVisionContent?: boolean;
}

export interface ChatCompletionResponse {
  message: string;
}

export async function sendChatMessage(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
  const response = await fetch("/api/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error("Falha ao enviar mensagem");
  }

  return response.json();
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

export function getFileType(filename: string): string {
  const extension = filename.toLowerCase().split('.').pop();
  
  const imageTypes = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'];
  const documentTypes = ['pdf', 'doc', 'docx', 'txt', 'rtf'];
  
  if (imageTypes.includes(extension || '')) return 'image';
  if (documentTypes.includes(extension || '')) return 'document';
  
  return 'file';
}
