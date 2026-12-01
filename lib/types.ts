import type { IconKey } from "@/components/FoodIcon";

export type Status = "made" | "try";

export type Idea = {
  id: string;
  user_id: string;
  name: string;
  icon: IconKey;
  photo_path: string | null;
  status: Status;
  times_made: number;
  ingredients: string[];
  note: string | null;
  recipe: string | null;
  source_url: string | null;
  folder_ids: string[];
  created_at: string;
  updated_at: string;
};

export type IdeaInput = {
  name: string;
  icon: IconKey;
  status: Status;
  ingredients: string[];
  note: string;
  recipe: string;
  source_url: string;
  folder_ids: string[];
};

export type Folder = {
  id: string;
  name: string;
  created_at: string;
};
