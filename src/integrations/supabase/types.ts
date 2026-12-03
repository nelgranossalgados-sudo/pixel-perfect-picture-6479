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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_emails: {
        Row: {
          email: string
        }
        ComputedFields: never
        Insert: {
          email: string
        }
        Update: {
          email?: string
        }
        Relationships: []
      }
      business_settings: {
        Row: {
          id: string
          instagram_handle: string
          instagram_url: string
          opening_hours: NonNullable<Json>
          pickup_city: string
          pickup_complement: string
          pickup_neighborhood: string
          pickup_number: string
          pickup_state: string
          pickup_street: string
          updated_at: string
          whatsapp_number: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          instagram_handle: string
          instagram_url: string
          opening_hours: NonNullable<Json>
          pickup_city: string
          pickup_complement?: string
          pickup_neighborhood: string
          pickup_number: string
          pickup_state: string
          pickup_street: string
          updated_at?: string
          whatsapp_number: string
        }
        Update: {
          id?: string
          instagram_handle?: string
          instagram_url?: string
          opening_hours?: NonNullable<Json>
          pickup_city?: string
          pickup_complement?: string
          pickup_neighborhood?: string
          pickup_number?: string
          pickup_state?: string
          pickup_street?: string
          updated_at?: string
          whatsapp_number?: string
        }
        Relationships: []
      }
      order_history: {
        Row: {
          after_data: NonNullable<Json>
          before_data: NonNullable<Json>
          changed_by: string | null
          created_at: string
          id: string
          order_id: string
        }
        ComputedFields: never
        Insert: {
          after_data: NonNullable<Json>
          before_data: NonNullable<Json>
          changed_by?: string | null
          created_at?: string
          id?: string
          order_id: string
        }
        Update: {
          after_data?: NonNullable<Json>
          before_data?: NonNullable<Json>
          changed_by?: string | null
          created_at?: string
          id?: string
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          customer: NonNullable<Json>
          id: string
          items: NonNullable<Json>
          original_data: NonNullable<Json>
          status: string
          subtotal: number
          webhook_error: string | null
          webhook_status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer: NonNullable<Json>
          id?: string
          items: NonNullable<Json>
          original_data: NonNullable<Json>
          status?: string
          subtotal: number
          webhook_error?: string | null
          webhook_status?: string
        }
        Update: {
          created_at?: string
          customer?: NonNullable<Json>
          id?: string
          items?: NonNullable<Json>
          original_data?: NonNullable<Json>
          status?: string
          subtotal?: number
          webhook_error?: string | null
          webhook_status?: string
        }
        Relationships: []
      }
      private_settings: {
        Row: {
          datacrazy_webhook_url: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          datacrazy_webhook_url: string
          id?: string
          updated_at?: string
        }
        Update: {
          datacrazy_webhook_url?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          active: boolean
          category: string
          description: string
          id: string
          illustrative: boolean
          image_url: string | null
          name: string
          sort_order: number
          variants: NonNullable<Json>
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category: string
          description?: string
          id?: string
          illustrative?: boolean
          image_url?: string | null
          name: string
          sort_order?: number
          variants: NonNullable<Json>
          video_url?: string | null
        }
        Update: {
          active?: boolean
          category?: string
          description?: string
          id?: string
          illustrative?: boolean
          image_url?: string | null
          name?: string
          sort_order?: number
          variants?: NonNullable<Json>
          video_url?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          active: boolean
          id: string
          message: string
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id: string
          message: string
          title: string
        }
        Update: {
          active?: boolean
          id?: string
          message?: string
          title?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      order_summary: { Args: { _from: string; _to: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
