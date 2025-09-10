import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, Bot, Clock, User } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface ActivityWithChatbotName {
  id: string;
  type: 'conversation_started' | 'message_sent' | 'chatbot_created' | 'chatbot_updated';
  chatbotId: string;
  chatbotName: string;
  conversationId?: string | null;
  description: string;
  createdAt: string;
  metadata?: any;
}

export default function History() {
  const { data: activities = [], isLoading } = useQuery<ActivityWithChatbotName[]>({
    queryKey: ["/api/activities"],
  });

  const getActivityIcon = (type: ActivityWithChatbotName['type']) => {
    switch (type) {
      case 'conversation_started':
        return <MessageCircle className="w-4 h-4" />;
      case 'message_sent':
        return <MessageCircle className="w-4 h-4" />;
      case 'chatbot_created':
        return <Bot className="w-4 h-4" />;
      case 'chatbot_updated':
        return <Bot className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getActivityColor = (type: ActivityWithChatbotName['type']) => {
    switch (type) {
      case 'conversation_started':
        return "bg-blue-100 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400";
      case 'message_sent':
        return "bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400";
      case 'chatbot_created':
        return "bg-purple-100 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400";
      case 'chatbot_updated':
        return "bg-orange-100 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400";
      default:
        return "bg-gray-100 text-gray-600 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getActivityTypeLabel = (type: ActivityWithChatbotName['type']) => {
    switch (type) {
      case 'conversation_started':
        return "Nova Conversa";
      case 'message_sent':
        return "Mensagem";
      case 'chatbot_created':
        return "Chatbot Criado";
      case 'chatbot_updated':
        return "Chatbot Atualizado";
      default:
        return "Atividade";
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 overflow-y-auto p-6">
        <div className="space-y-4">
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Histórico</h1>
          <p className="text-muted-foreground">Carregando atividades...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Histórico</h1>
          <p className="text-muted-foreground mt-1">
            Todas as atividades recentes dos seus chatbots
          </p>
        </div>

        {/* Activities */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Atividades Recentes
            </CardTitle>
            <CardDescription>
              Últimas ações e interações com seus chatbots
            </CardDescription>
          </CardHeader>
          <CardContent>
            {activities.length === 0 ? (
              <div className="text-center py-8">
                <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">Nenhuma atividade ainda</h3>
                <p className="text-muted-foreground">
                  Quando você interagir com seus chatbots, as atividades aparecerão aqui.
                </p>
              </div>
            ) : (
              <ScrollArea className="h-[600px] pr-4">
                <div className="space-y-4">
                  {activities.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex items-start gap-4 p-4 rounded-lg border border-border hover-elevate"
                      data-testid={`activity-${activity.id}`}
                    >
                      <div className={`p-2 rounded-full ${getActivityColor(activity.type)}`}>
                        {getActivityIcon(activity.type)}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-xs">
                            {getActivityTypeLabel(activity.type)}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {formatDistanceToNow(new Date(activity.createdAt), {
                              addSuffix: true,
                              locale: ptBR
                            })}
                          </span>
                        </div>
                        <h4 className="font-medium text-foreground">
                          {activity.chatbotName}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {activity.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}