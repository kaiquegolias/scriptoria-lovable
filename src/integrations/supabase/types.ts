export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3"
  }
  public: {
    Tables: {
      ai_analysis_cache: {
        Row: {
          analysis_result: NonNullable<Json>
          analysis_type: string
          created_at: string
          expires_at: string
          id: string
          metrics_snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          analysis_result: NonNullable<Json>
          analysis_type: string
          created_at?: string
          expires_at?: string
          id?: string
          metrics_snapshot: NonNullable<Json>
        }
        Update: {
          analysis_result?: NonNullable<Json>
          analysis_type?: string
          created_at?: string
          expires_at?: string
          id?: string
          metrics_snapshot?: NonNullable<Json>
        }
        Relationships: []
      }
      alert_history: {
        Row: {
          alert_id: string
          id: string
          matched_logs_count: number
          notification_error: string | null
          notification_sent: boolean
          sample_logs: Json | null
          triggered_at: string
        }
        ComputedFields: never
        Insert: {
          alert_id: string
          id?: string
          matched_logs_count?: number
          notification_error?: string | null
          notification_sent?: boolean
          sample_logs?: Json | null
          triggered_at?: string
        }
        Update: {
          alert_id?: string
          id?: string
          matched_logs_count?: number
          notification_error?: string | null
          notification_sent?: boolean
          sample_logs?: Json | null
          triggered_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "alert_history_alert_id_fkey"
            columns: ["alert_id"]
            isOneToOne: false
            referencedRelation: "alerts"
            referencedColumns: ["id"]
          },
        ]
      }
      alerts: {
        Row: {
          condition_query: string
          created_at: string
          custom_message: string | null
          description: string | null
          email_recipients: string[] | null
          id: string
          last_triggered_at: string | null
          name: string
          notify_email: boolean
          notify_internal: boolean
          status: Database["public"]["Enums"]["alert_status"]
          threshold: number
          time_window_minutes: number
          trigger_count: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          condition_query: string
          created_at?: string
          custom_message?: string | null
          description?: string | null
          email_recipients?: string[] | null
          id?: string
          last_triggered_at?: string | null
          name: string
          notify_email?: boolean
          notify_internal?: boolean
          status?: Database["public"]["Enums"]["alert_status"]
          threshold?: number
          time_window_minutes?: number
          trigger_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          condition_query?: string
          created_at?: string
          custom_message?: string | null
          description?: string | null
          email_recipients?: string[] | null
          id?: string
          last_triggered_at?: string | null
          name?: string
          notify_email?: boolean
          notify_internal?: boolean
          status?: Database["public"]["Enums"]["alert_status"]
          threshold?: number
          time_window_minutes?: number
          trigger_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          ip_address: string | null
          metadata: Json | null
          new_data: Json | null
          old_data: Json | null
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          new_data?: Json | null
          old_data?: Json | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          new_data?: Json | null
          old_data?: Json | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      chamados: {
        Row: {
          acompanhamento: string
          assunto: string | null
          campos_personalizados: Json | null
          categoria: string | null
          classificacao: string | null
          data_abertura_portal: string | null
          data_atualizacao: string
          data_criacao: string
          data_exclusao: string | null
          data_limite: string | null
          descricao_completa: string | null
          estruturante: string
          id: string
          links: string[] | null
          motivo_exclusao: string | null
          nivel: string
          numero_chamado: string | null
          orgao: string | null
          pen_modulo: string | null
          pen_po: string | null
          pen_po_substituto: string | null
          pen_produto: string | null
          pen_representante_tecnico: string | null
          previsao_solucao: string | null
          prioridade: string | null
          responsavel: string | null
          sla_atendimento: string | null
          sla_solucao: string | null
          status: string
          tem_anexo: boolean | null
          time_atendimento: string | null
          tipo_chamado: string | null
          titulo: string
          user_id: string
          usuario_cpf: string | null
          usuario_email: string | null
          usuario_nome: string | null
          usuario_telefone: string | null
        }
        ComputedFields: never
        Insert: {
          acompanhamento: string
          assunto?: string | null
          campos_personalizados?: Json | null
          categoria?: string | null
          classificacao?: string | null
          data_abertura_portal?: string | null
          data_atualizacao?: string
          data_criacao?: string
          data_exclusao?: string | null
          data_limite?: string | null
          descricao_completa?: string | null
          estruturante: string
          id?: string
          links?: string[] | null
          motivo_exclusao?: string | null
          nivel: string
          numero_chamado?: string | null
          orgao?: string | null
          pen_modulo?: string | null
          pen_po?: string | null
          pen_po_substituto?: string | null
          pen_produto?: string | null
          pen_representante_tecnico?: string | null
          previsao_solucao?: string | null
          prioridade?: string | null
          responsavel?: string | null
          sla_atendimento?: string | null
          sla_solucao?: string | null
          status: string
          tem_anexo?: boolean | null
          time_atendimento?: string | null
          tipo_chamado?: string | null
          titulo: string
          user_id: string
          usuario_cpf?: string | null
          usuario_email?: string | null
          usuario_nome?: string | null
          usuario_telefone?: string | null
        }
        Update: {
          acompanhamento?: string
          assunto?: string | null
          campos_personalizados?: Json | null
          categoria?: string | null
          classificacao?: string | null
          data_abertura_portal?: string | null
          data_atualizacao?: string
          data_criacao?: string
          data_exclusao?: string | null
          data_limite?: string | null
          descricao_completa?: string | null
          estruturante?: string
          id?: string
          links?: string[] | null
          motivo_exclusao?: string | null
          nivel?: string
          numero_chamado?: string | null
          orgao?: string | null
          pen_modulo?: string | null
          pen_po?: string | null
          pen_po_substituto?: string | null
          pen_produto?: string | null
          pen_representante_tecnico?: string | null
          previsao_solucao?: string | null
          prioridade?: string | null
          responsavel?: string | null
          sla_atendimento?: string | null
          sla_solucao?: string | null
          status?: string
          tem_anexo?: boolean | null
          time_atendimento?: string | null
          tipo_chamado?: string | null
          titulo?: string
          user_id?: string
          usuario_cpf?: string | null
          usuario_email?: string | null
          usuario_nome?: string | null
          usuario_telefone?: string | null
        }
        Relationships: []
      }
      cortana_queries: {
        Row: {
          confidence: number | null
          created_at: string
          dominio: string
          error_message: string | null
          id: string
          latency_ms: number | null
          mode: string | null
          pergunta: string
          resposta_preview: string | null
          sources: Json | null
          success: boolean | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          confidence?: number | null
          created_at?: string
          dominio?: string
          error_message?: string | null
          id?: string
          latency_ms?: number | null
          mode?: string | null
          pergunta: string
          resposta_preview?: string | null
          sources?: Json | null
          success?: boolean | null
          user_id: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          dominio?: string
          error_message?: string | null
          id?: string
          latency_ms?: number | null
          mode?: string | null
          pergunta?: string
          resposta_preview?: string | null
          sources?: Json | null
          success?: boolean | null
          user_id?: string
        }
        Relationships: []
      }
      diary_entries: {
        Row: {
          chamado_ids: string[] | null
          completed: boolean
          created_at: string
          description: string | null
          due_date: string | null
          due_time: string | null
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chamado_ids?: string[] | null
          completed?: boolean
          created_at?: string
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          id?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          chamado_ids?: string[] | null
          completed?: boolean
          created_at?: string
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dismissed_alerts: {
        Row: {
          alert_id: string
          dismissed_at: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alert_id: string
          dismissed_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          alert_id?: string
          dismissed_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      dismissed_notifications: {
        Row: {
          dismissed_at: string | null
          id: string
          ticket_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          dismissed_at?: string | null
          id?: string
          ticket_id: string
          user_id: string
        }
        Update: {
          dismissed_at?: string | null
          id?: string
          ticket_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dismissed_notifications_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "chamados"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_documents: {
        Row: {
          category: string | null
          content: string
          created_at: string
          dominio: string
          id: string
          keywords: string[] | null
          source: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          content: string
          created_at?: string
          dominio?: string
          id?: string
          keywords?: string[] | null
          source?: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string
          dominio?: string
          id?: string
          keywords?: string[] | null
          source?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      kb_vectors: {
        Row: {
          content_preview: string | null
          created_at: string | null
          id: string
          keywords: string[] | null
          source_id: string
          source_type: string
          title: string | null
          tokens: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          content_preview?: string | null
          created_at?: string | null
          id?: string
          keywords?: string[] | null
          source_id: string
          source_type: string
          title?: string | null
          tokens?: Json | null
          updated_at?: string | null
        }
        Update: {
          content_preview?: string | null
          created_at?: string | null
          id?: string
          keywords?: string[] | null
          source_id?: string
          source_type?: string
          title?: string | null
          tokens?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      notifications_log: {
        Row: {
          action: string
          created_at: string | null
          id: string
          ticket_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          id?: string
          ticket_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: string
          ticket_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_log_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "chamados"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          cargo: string | null
          created_at: string
          empresa: string | null
          nome: string | null
          telefone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cargo?: string | null
          created_at?: string
          empresa?: string | null
          nome?: string | null
          telefone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cargo?: string | null
          created_at?: string
          empresa?: string | null
          nome?: string | null
          telefone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_queries: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_favorite: boolean
          name: string
          query: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_favorite?: boolean
          name: string
          query: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_favorite?: boolean
          name?: string
          query?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      scripts: {
        Row: {
          created_at: string
          estruturante: string
          id: string
          modelo: string
          nivel: string
          nome: string
          produto: string | null
          situacao: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estruturante: string
          id?: string
          modelo: string
          nivel: string
          nome: string
          produto?: string | null
          situacao: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          estruturante?: string
          id?: string
          modelo?: string
          nivel?: string
          nome?: string
          produto?: string | null
          situacao?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      scripts_library: {
        Row: {
          content: string
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          pre_condicoes: string | null
          scripts_relacionados: string[] | null
          sistema: string | null
          success_rate: number | null
          tags: string[] | null
          title: string
          updated_at: string | null
          usage_count: number | null
          versao: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          pre_condicoes?: string | null
          scripts_relacionados?: string[] | null
          sistema?: string | null
          success_rate?: number | null
          tags?: string[] | null
          title: string
          updated_at?: string | null
          usage_count?: number | null
          versao?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          pre_condicoes?: string | null
          scripts_relacionados?: string[] | null
          sistema?: string | null
          success_rate?: number | null
          tags?: string[] | null
          title?: string
          updated_at?: string | null
          usage_count?: number | null
          versao?: string | null
        }
        Relationships: []
      }
      supervisor_health: {
        Row: {
          created_at: string | null
          details: Json | null
          id: string
          last_check: string | null
          status: string
          subsystem: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          details?: Json | null
          id?: string
          last_check?: string | null
          status?: string
          subsystem: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          details?: Json | null
          id?: string
          last_check?: string | null
          status?: string
          subsystem?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      system_logs: {
        Row: {
          entity_id: string | null
          entity_type: string | null
          event_type: Database["public"]["Enums"]["log_event_type"]
          id: string
          ip_address: string | null
          message: string
          origin: string
          payload: Json | null
          severity: Database["public"]["Enums"]["log_severity"]
          timestamp: string
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          entity_id?: string | null
          entity_type?: string | null
          event_type: Database["public"]["Enums"]["log_event_type"]
          id?: string
          ip_address?: string | null
          message: string
          origin?: string
          payload?: Json | null
          severity?: Database["public"]["Enums"]["log_severity"]
          timestamp?: string
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          entity_id?: string | null
          entity_type?: string | null
          event_type?: Database["public"]["Enums"]["log_event_type"]
          id?: string
          ip_address?: string | null
          message?: string
          origin?: string
          payload?: Json | null
          severity?: Database["public"]["Enums"]["log_severity"]
          timestamp?: string
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      ticket_followups: {
        Row: {
          content: string | null
          created_at: string | null
          created_by: string | null
          id: string
          ticket_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          ticket_id: string
          type: string
        }
        Update: {
          content?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          ticket_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_followups_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "chamados"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_suggestions: {
        Row: {
          applied: boolean | null
          created_at: string | null
          feedback: string | null
          feedback_at: string | null
          id: string
          score: number
          script_id: string | null
          suggested_ticket_id: string | null
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          applied?: boolean | null
          created_at?: string | null
          feedback?: string | null
          feedback_at?: string | null
          id?: string
          score: number
          script_id?: string | null
          suggested_ticket_id?: string | null
          ticket_id: string
        }
        Update: {
          applied?: boolean | null
          created_at?: string | null
          feedback?: string | null
          feedback_at?: string | null
          id?: string
          score?: number
          script_id?: string | null
          suggested_ticket_id?: string | null
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_suggestions_script_id_fkey"
            columns: ["script_id"]
            isOneToOne: false
            referencedRelation: "scripts_library"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_suggestions_suggested_ticket_id_fkey"
            columns: ["suggested_ticket_id"]
            isOneToOne: false
            referencedRelation: "chamados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_suggestions_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "chamados"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      alert_status: "active" | "paused" | "triggered"
      log_event_type:
        | "chamado_created"
        | "chamado_updated"
        | "chamado_deleted"
        | "chamado_status_changed"
        | "script_created"
        | "script_updated"
        | "script_deleted"
        | "script_executed"
        | "user_login"
        | "user_logout"
        | "user_signup"
        | "error"
        | "system"
        | "custom"
      log_severity: "info" | "warning" | "error" | "critical"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      alert_status: ["active", "paused", "triggered"],
      log_event_type: [
        "chamado_created",
        "chamado_updated",
        "chamado_deleted",
        "chamado_status_changed",
        "script_created",
        "script_updated",
        "script_deleted",
        "script_executed",
        "user_login",
        "user_logout",
        "user_signup",
        "error",
        "system",
        "custom",
      ],
      log_severity: ["info", "warning", "error", "critical"],
    },
  },
} as const
