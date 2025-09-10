import { useState } from "react";
import { Edit, Trash2, Clock, Bot } from "lucide-react";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { CreateChatbotModal } from "@/components/create-chatbot-modal";
import { useDeleteChatbot } from "@/hooks/use-chatbots";
import { getLastUsedTime } from "@/lib/chatbot-storage";
import type { Chatbot } from "@shared/schema";

interface ChatbotCardProps {
  chatbot: Chatbot;
}

export function ChatbotCard({ chatbot }: ChatbotCardProps) {
  const [, setLocation] = useLocation();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const deleteChatbot = useDeleteChatbot();

  const handleCardClick = () => {
    setLocation(`/chat/${chatbot.id}`);
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditModalOpen(true);
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteChatbot.mutateAsync(chatbot.id);
  };

  const gradientColors = [
    "from-blue-500 to-purple-600",
    "from-green-500 to-emerald-600", 
    "from-orange-500 to-red-600",
    "from-purple-500 to-pink-600",
    "from-indigo-500 to-blue-600",
    "from-teal-500 to-cyan-600"
  ];

  const gradientIndex = chatbot.id.charCodeAt(0) % gradientColors.length;
  const gradient = gradientColors[gradientIndex];

  return (
    <>
      <Card 
        className="hover-scale cursor-pointer hover-elevate transition-all duration-200"
        onClick={handleCardClick}
        data-testid={`chatbot-card-${chatbot.id}`}
      >
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className={`w-12 h-12 bg-gradient-to-br ${gradient} rounded-lg flex items-center justify-center`}>
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground" data-testid={`chatbot-name-${chatbot.id}`}>
                  {chatbot.name}
                </h3>
                <p className="text-sm text-muted-foreground">{chatbot.model}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge 
                variant={chatbot.isActive ? "default" : "secondary"}
                className={chatbot.isActive ? "bg-accent/10 text-accent" : ""}
                data-testid={`chatbot-status-${chatbot.id}`}
              >
                {chatbot.isActive ? "Ativo" : "Pausado"}
              </Badge>
            </div>
          </div>
          
          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium text-foreground mb-1">Persona:</p>
              <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`chatbot-persona-${chatbot.id}`}>
                {chatbot.persona}
              </p>
            </div>
            
            <div>
              <p className="text-sm font-medium text-foreground mb-1">Tarefa:</p>
              <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`chatbot-task-${chatbot.id}`}>
                {chatbot.task}
              </p>
            </div>
          </div>
          
          <div className="mt-6 flex items-center justify-between">
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span data-testid={`chatbot-last-used-${chatbot.id}`}>
                {getLastUsedTime(chatbot.id)}
              </span>
            </div>
            <div className="flex items-center space-x-1">
              <Button 
                variant="ghost" 
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                onClick={handleEdit}
                data-testid={`button-edit-chatbot-${chatbot.id}`}
              >
                <Edit className="w-4 h-4" />
              </Button>
              
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={(e) => e.stopPropagation()}
                    data-testid={`button-delete-chatbot-${chatbot.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                    <AlertDialogDescription>
                      Tem certeza que deseja excluir o chatbot "{chatbot.name}"? Esta ação não pode ser desfeita e todas as conversas relacionadas serão perdidas.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction 
                      onClick={handleDelete}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Excluir
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </CardContent>
      </Card>

      <CreateChatbotModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        chatbot={chatbot}
      />
    </>
  );
}
