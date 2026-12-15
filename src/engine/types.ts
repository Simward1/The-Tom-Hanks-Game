export interface Actor {
  id: number;
  name: string;
  profilePath: string | null;
  /** 'A' = A-list, 'B' = rest of the pool. Absent for actors the player nominated themselves. */
  tier?: 'A' | 'B';
}

export interface Film {
  id: number;
  title: string;
  year: string; // "" if unknown
  posterPath: string | null;
  popularity: number;
  /** Other accepted names: original title and English alternative titles. */
  altTitles: string[];
}
