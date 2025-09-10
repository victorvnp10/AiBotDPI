import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  Settings as SettingsIcon, 
  Zap, 
  Shield, 
  Timer, 
  Cpu,
  DollarSign,
  AlertTriangle 
} from "lucide-react";

interface UserSettings {
  id: string;
  dailyTokenLimit: number;
  tokenUsageToday: number;
  maxConcurrentConversations: number;
  defaultModel: string;
  enableRateLimiting: boolean;
  rateLimitPerMinute: number;
  autoSaveConversations: boolean;
  enableNotifications: boolean;
  maxResponseTokens: number;
  temperature: number;
}

export default function Settings() {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const { data: settings, isLoading } = useQuery<UserSettings>({
    queryKey: ["/api/user/settings"],
  });

  const [localSettings, setLocalSettings] = useState<Partial<UserSettings>>({
    dailyTokenLimit: 50000,
    maxConcurrentConversations: 5,
    defaultModel: "gpt-4o",
    enableRateLimiting: true,
    rateLimitPerMinute: 10,
    autoSaveConversations: true,
    enableNotifications: true,
    maxResponseTokens: 1500,
    temperature: 0.7,
  });

  // Sync local settings with server data
  useEffect(() => {
    if (settings) {
      setLocalSettings({
        dailyTokenLimit: settings.dailyTokenLimit,
        maxConcurrentConversations: settings.maxConcurrentConversations,
        defaultModel: settings.defaultModel,
        enableRateLimiting: settings.enableRateLimiting,
        rateLimitPerMinute: settings.rateLimitPerMinute,
        autoSaveConversations: settings.autoSaveConversations,
        enableNotifications: settings.enableNotifications,
        maxResponseTokens: settings.maxResponseTokens,
        temperature: settings.temperature,
      });
    }
  }, [settings]);

  const saveSettings = useMutation({
    mutationFn: async (newSettings: Partial<UserSettings>) => {
      const response = await fetch("/api/user/settings", {
        method: "PUT",
        body: JSON.stringify(newSettings),
        headers: { "Content-Type": "application/json" }
      });
      
      if (!response.ok) {
        throw new Error("Failed to save settings");
      }
      
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Configurações salvas",
        description: "Suas preferências foram atualizadas com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/settings"] });
    },
    onError: () => {
      toast({
        title: "Erro ao salvar",
        description: "Não foi possível salvar as configurações. Tente novamente.",
        variant: "destructive",
      });
    }
  });

  const handleSave = async () => {
    setIsSaving(true);
    await saveSettings.mutateAsync(localSettings);
    setIsSaving(false);
  };

  const updateSetting = (key: keyof UserSettings, value: any) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  const tokenUsagePercentage = settings 
    ? Math.round((settings.tokenUsageToday / settings.dailyTokenLimit) * 100)
    : 0;

  if (isLoading) {
    return (
      <div className="flex-1 overflow-y-auto p-6">
        <div className="space-y-4">
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Configurações</h1>
          <p className="text-muted-foreground">Carregando configurações...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Configurações</h1>
          <p className="text-muted-foreground mt-1">
            Gerencie os limites e controles dos seus chatbots
          </p>
        </div>

        <div className="space-y-6">
          {/* Token Management */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5" />
                Gerenciamento de Tokens
              </CardTitle>
              <CardDescription>
                Configure limites diários e monitore o uso de tokens
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="dailyLimit">Limite Diário de Tokens</Label>
                <Input
                  id="dailyLimit"
                  type="number"
                  value={localSettings.dailyTokenLimit || 50000}
                  onChange={(e) => updateSetting('dailyTokenLimit', parseInt(e.target.value))}
                  data-testid="input-daily-token-limit"
                />
                <p className="text-sm text-muted-foreground">
                  Limite máximo de tokens que podem ser consumidos por dia
                </p>
              </div>

              {settings && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Uso de Tokens Hoje</span>
                    <span>{settings.tokenUsageToday.toLocaleString()} / {settings.dailyTokenLimit.toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all ${
                        tokenUsagePercentage > 90 
                          ? 'bg-red-500' 
                          : tokenUsagePercentage > 70 
                            ? 'bg-yellow-500' 
                            : 'bg-green-500'
                      }`}
                      style={{ width: `${Math.min(tokenUsagePercentage, 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={tokenUsagePercentage > 90 ? "destructive" : "secondary"}>
                      {tokenUsagePercentage}% usado
                    </Badge>
                    {tokenUsagePercentage > 90 && (
                      <div className="flex items-center gap-1 text-red-500">
                        <AlertTriangle className="w-4 h-4" />
                        <span className="text-sm">Limite quase atingido</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label>Tokens Máximos por Resposta</Label>
                <Slider
                  value={[localSettings.maxResponseTokens || 1500]}
                  onValueChange={(value) => updateSetting('maxResponseTokens', value[0])}
                  max={4000}
                  min={100}
                  step={100}
                  className="w-full"
                  data-testid="slider-max-response-tokens"
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>100</span>
                  <span className="font-medium">{localSettings.maxResponseTokens || 1500} tokens</span>
                  <span>4000</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Performance & Limits */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cpu className="w-5 h-5" />
                Performance e Limites
              </CardTitle>
              <CardDescription>
                Configure limites de uso e performance dos chatbots
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="maxConversations">Conversas Simultâneas Máximas</Label>
                <Input
                  id="maxConversations"
                  type="number"
                  value={localSettings.maxConcurrentConversations || 5}
                  onChange={(e) => updateSetting('maxConcurrentConversations', parseInt(e.target.value))}
                  data-testid="input-max-concurrent-conversations"
                />
                <p className="text-sm text-muted-foreground">
                  Número máximo de conversas ativas simultaneamente
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="defaultModel">Modelo Padrão</Label>
                <Select 
                  value={localSettings.defaultModel || "gpt-4o"} 
                  onValueChange={(value) => updateSetting('defaultModel', value)}
                >
                  <SelectTrigger data-testid="select-default-model">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gpt-5">GPT-5 (Mais avançado)</SelectItem>
                    <SelectItem value="gpt-4o">GPT-4o (Recomendado)</SelectItem>
                    <SelectItem value="gpt-4">GPT-4 (Estável)</SelectItem>
                    <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo (Rápido)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Temperatura do Modelo</Label>
                <Slider
                  value={[localSettings.temperature || 0.7]}
                  onValueChange={(value) => updateSetting('temperature', value[0])}
                  max={2.0}
                  min={0.0}
                  step={0.1}
                  className="w-full"
                  data-testid="slider-temperature"
                />
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>0.0 (Determinístico)</span>
                  <span className="font-medium">{localSettings.temperature || 0.7}</span>
                  <span>2.0 (Criativo)</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Rate Limiting */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Timer className="w-5 h-5" />
                Controle de Taxa
              </CardTitle>
              <CardDescription>
                Configure limites de requisições para evitar sobrecarga
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="enableRateLimit">Ativar Limite de Taxa</Label>
                  <p className="text-sm text-muted-foreground">
                    Limita o número de mensagens por minuto
                  </p>
                </div>
                <Switch
                  id="enableRateLimit"
                  checked={localSettings.enableRateLimiting || false}
                  onCheckedChange={(checked) => updateSetting('enableRateLimiting', checked)}
                  data-testid="switch-enable-rate-limiting"
                />
              </div>

              {localSettings.enableRateLimiting && (
                <div className="space-y-2">
                  <Label htmlFor="rateLimit">Mensagens por Minuto</Label>
                  <Input
                    id="rateLimit"
                    type="number"
                    value={localSettings.rateLimitPerMinute || 10}
                    onChange={(e) => updateSetting('rateLimitPerMinute', parseInt(e.target.value))}
                    data-testid="input-rate-limit-per-minute"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* General Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <SettingsIcon className="w-5 h-5" />
                Configurações Gerais
              </CardTitle>
              <CardDescription>
                Configurações adicionais do sistema
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="autoSave">Salvar Conversas Automaticamente</Label>
                  <p className="text-sm text-muted-foreground">
                    Salva todas as conversas automaticamente
                  </p>
                </div>
                <Switch
                  id="autoSave"
                  checked={localSettings.autoSaveConversations || true}
                  onCheckedChange={(checked) => updateSetting('autoSaveConversations', checked)}
                  data-testid="switch-auto-save-conversations"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="notifications">Ativar Notificações</Label>
                  <p className="text-sm text-muted-foreground">
                    Receba notificações sobre atividades importantes
                  </p>
                </div>
                <Switch
                  id="notifications"
                  checked={localSettings.enableNotifications || true}
                  onCheckedChange={(checked) => updateSetting('enableNotifications', checked)}
                  data-testid="switch-enable-notifications"
                />
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button 
              onClick={handleSave} 
              disabled={isSaving || saveSettings.isPending}
              data-testid="button-save-settings"
            >
              {isSaving ? "Salvando..." : "Salvar Configurações"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}