import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { ChatbotCard } from "@/components/chatbot-card";
import { CreateChatbotModal } from "@/components/create-chatbot-modal";
import { useChatbots } from "@/hooks/use-chatbots";

interface Stats {
  totalBots: number;
  activeBots: number;
  todayChats: number;
}

export default function Dashboard() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  const { data: stats } = useQuery<Stats>({
    queryKey: ["/api/stats"],
  });

  const { data: chatbots = [], isLoading } = useChatbots();

  const filteredChatbots = chatbots.filter(chatbot => {
    const matchesSearch = chatbot.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         chatbot.persona.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         chatbot.task.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesFilter = filterStatus === "all" || 
                         (filterStatus === "active" && chatbot.isActive) ||
                         (filterStatus === "inactive" && !chatbot.isActive);
    
    return matchesSearch && matchesFilter;
  });

  const statsCards = [
    {
      title: "Chatbots",
      value: stats?.totalBots || 0,
      icon: "🤖",
      color: "bg-primary/10 text-primary"
    },
    {
      title: "Ativos", 
      value: stats?.activeBots || 0,
      icon: "⚡",
      color: "bg-accent/10 text-accent"
    },
    {
      title: "Conversas Hoje",
      value: stats?.todayChats || 0,
      icon: "💬",
      color: "bg-blue-100 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400"
    }
  ];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 sm:px-6 lg:px-8 py-8">
        {/* Top Bar */}
        <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6 mb-8">
          <form className="relative flex flex-1">
            <Search className="pointer-events-none absolute inset-y-0 left-0 h-full w-5 text-muted-foreground ml-3" />
            <Input 
              className="pl-11 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0" 
              placeholder="Buscar chatbots..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="input-search-chatbots"
            />
          </form>
          
          <div className="flex items-center gap-x-4 lg:gap-x-6">
            <Button 
              onClick={() => setIsCreateModalOpen(true)}
              data-testid="button-create-chatbot"
            >
              <Plus className="mr-2 h-4 w-4" />
              Novo Chatbot
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-8">
          {statsCards.map((stat, index) => (
            <Card key={index} className="shadow-sm">
              <CardContent className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${stat.color}`}>
                      <span className="text-lg">{stat.icon}</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-muted-foreground truncate">{stat.title}</dt>
                      <dd className="text-lg font-medium text-foreground" data-testid={`stat-${stat.title.toLowerCase().replace(/\s+/g, '-')}`}>
                        {stat.value}
                      </dd>
                    </dl>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Chatbots Grid */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-foreground">Chatbots</h2>
            <div className="flex items-center space-x-2">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-32" data-testid="select-filter-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="active">Ativos</SelectItem>
                  <SelectItem value="inactive">Inativos</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Chatbots List */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="space-y-3">
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-4 bg-muted rounded w-1/2"></div>
                    <div className="h-20 bg-muted rounded"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredChatbots.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <div className="text-muted-foreground">
                {searchQuery || filterStatus !== "all" ? 
                  "Nenhum chatbot encontrado com os filtros aplicados." :
                  "Nenhum chatbot criado ainda. Crie seu primeiro chatbot!"
                }
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="chatbots-grid">
            {filteredChatbots.map((chatbot) => (
              <ChatbotCard key={chatbot.id} chatbot={chatbot} />
            ))}
          </div>
        )}

        <CreateChatbotModal 
          isOpen={isCreateModalOpen} 
          onClose={() => setIsCreateModalOpen(false)} 
        />
      </div>
    </div>
  );
}
