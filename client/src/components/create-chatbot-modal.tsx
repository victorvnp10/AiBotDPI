import { useEffect } from "react";
import { X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useCreateChatbot, useUpdateChatbot } from "@/hooks/use-chatbots";
import { OPENAI_MODELS, DEFAULT_MODEL } from "@/lib/openai";
import type { Chatbot } from "@shared/schema";

const chatbotSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  model: z.string().min(1, "Modelo é obrigatório"),
  category: z.string().optional(),
  persona: z.string().min(1, "Persona é obrigatória"),
  task: z.string().min(1, "Tarefa é obrigatória"),
  instruction: z.string().min(1, "Instrução é obrigatória"),
  output: z.string().min(1, "Saída é obrigatória"),
  initialMessage: z.string().min(1, "Mensagem inicial é obrigatória"),
  isActive: z.boolean().default(true),
});

type ChatbotFormData = z.infer<typeof chatbotSchema>;

interface CreateChatbotModalProps {
  isOpen: boolean;
  onClose: () => void;
  chatbot?: Chatbot;
}

const categories = [
  "Vendas",
  "Suporte",
  "Educação",
  "Entretenimento",
  "Outros",
];

export function CreateChatbotModal({ isOpen, onClose, chatbot }: CreateChatbotModalProps) {
  const createChatbot = useCreateChatbot();
  const updateChatbot = useUpdateChatbot();
  const isEditing = !!chatbot;

  const form = useForm<ChatbotFormData>({
    resolver: zodResolver(chatbotSchema),
    defaultValues: {
      name: "",
      model: DEFAULT_MODEL,
      category: "Outros",
      persona: "",
      task: "",
      instruction: "",
      output: "",
      initialMessage: "",
      isActive: true,
    },
  });

  // Reset form when modal opens/closes or chatbot changes
  useEffect(() => {
    if (isOpen) {
      if (chatbot) {
        form.reset({
          name: chatbot.name,
          model: chatbot.model,
          category: chatbot.category || "Outros",
          persona: chatbot.persona,
          task: chatbot.task,
          instruction: chatbot.instruction,
          output: chatbot.output,
          initialMessage: chatbot.initialMessage,
          isActive: chatbot.isActive,
        });
      } else {
        form.reset({
          name: "",
          model: DEFAULT_MODEL,
          category: "Outros",
          persona: "",
          task: "",
          instruction: "",
          output: "",
          initialMessage: "",
          isActive: true,
        });
      }
    }
  }, [isOpen, chatbot, form]);

  const onSubmit = async (data: ChatbotFormData) => {
    try {
      if (isEditing && chatbot) {
        await updateChatbot.mutateAsync({ id: chatbot.id, data });
      } else {
        await createChatbot.mutateAsync(data);
      }
      onClose();
    } catch (error) {
      console.error("Error saving chatbot:", error);
    }
  };

  const isPending = createChatbot.isPending || updateChatbot.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="modal-create-chatbot">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle data-testid="modal-title">
              {isEditing ? "Editar Chatbot" : "Criar Novo Chatbot"}
            </DialogTitle>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={onClose}
              data-testid="button-close-modal"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome do Chatbot</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Ex: Assistente de Vendas" 
                          {...field}
                          data-testid="input-chatbot-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="model"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Modelo OpenAI</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-model">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {OPENAI_MODELS.map((model) => (
                          <SelectItem key={model.value} value={model.value}>
                            <div>
                              <div className="font-medium">{model.label}</div>
                              <div className="text-sm text-muted-foreground">{model.description}</div>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoria</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-category">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-6 border-t border-border pt-6">
              <h4 className="text-lg font-medium text-foreground">Configuração dos 4 Fundamentos</h4>

              <FormField
                control={form.control}
                name="persona"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>1. Persona (Quem é o chatbot)</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        placeholder="Ex: Você é um especialista em vendas B2B com 10 anos de experiência em tecnologia..."
                        {...field}
                        data-testid="textarea-persona"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="task"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>2. Tarefa (O que deve realizar)</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        placeholder="Ex: Qualificar leads interessados em nossos produtos, identificar necessidades específicas e agendar reuniões..."
                        {...field}
                        data-testid="textarea-task"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="instruction"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>3. Instrução (Como deve realizar)</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        placeholder="Ex: Faça perguntas abertas, seja empático, use linguagem profissional mas acessível..."
                        {...field}
                        data-testid="textarea-instruction"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="output"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>4. Saída (Como deve entregar a resposta)</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        placeholder="Ex: Responda em formato estruturado com resumo das necessidades, próximos passos e call-to-action..."
                        {...field}
                        data-testid="textarea-output"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="border-t border-border pt-6">
              <FormField
                control={form.control}
                name="initialMessage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mensagem Inicial</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        placeholder="Ex: Olá! Sou seu assistente de vendas. Como posso ajudá-lo hoje?"
                        {...field}
                        data-testid="textarea-initial-message"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex items-center justify-end space-x-3 pt-6">
              <Button 
                type="button" 
                variant="ghost" 
                onClick={onClose}
                disabled={isPending}
                data-testid="button-cancel"
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                disabled={isPending}
                data-testid="button-save-chatbot"
              >
                {isPending ? "Salvando..." : (isEditing ? "Atualizar Chatbot" : "Criar Chatbot")}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
