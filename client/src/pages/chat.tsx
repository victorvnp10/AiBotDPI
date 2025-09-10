import { useParams } from "wouter";
import { ChatInterface } from "@/components/chat-interface";

export default function Chat() {
  const params = useParams();
  const chatbotId = params.chatbotId as string;
  const conversationId = params.conversationId as string | undefined;

  if (!chatbotId) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-foreground mb-2">Chatbot não encontrado</h2>
          <p className="text-muted-foreground">O chatbot especificado não existe.</p>
        </div>
      </div>
    );
  }

  return <ChatInterface chatbotId={chatbotId} conversationId={conversationId} />;
}
