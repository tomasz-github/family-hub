export type RoadSignCategory = 'A' | 'B' | 'C' | 'D';

export type RoadSignCode =
  | 'A-1'
  | 'A-2'
  | 'A-7'
  | 'A-9'
  | 'A-10'
  | 'A-17'
  | 'A-29'
  | 'A-30'
  | 'B-1'
  | 'B-2'
  | 'B-9'
  | 'B-20'
  | 'B-21'
  | 'B-22'
  | 'B-23'
  | 'B-25'
  | 'B-33'
  | 'B-35'
  | 'B-36'
  | 'C-2'
  | 'C-4'
  | 'C-5'
  | 'C-12'
  | 'C-13'
  | 'C-16'
  | 'D-1'
  | 'D-2'
  | 'D-3'
  | 'D-6'
  | 'D-18';

export interface RoadSignDef {
  code: RoadSignCode;
  name: string;
  category: RoadSignCategory;
}

export const POLISH_ROAD_SIGNS: RoadSignDef[] = [
  // Ostrzegawcze (8)
  { code: 'A-1', name: 'Niebezpieczny zakręt w prawo', category: 'A' },
  { code: 'A-2', name: 'Niebezpieczny zakręt w lewo', category: 'A' },
  { code: 'A-7', name: 'Ustąp pierwszeństwa', category: 'A' },
  { code: 'A-9', name: 'Przejazd kolejowy z zaporami', category: 'A' },
  { code: 'A-10', name: 'Przejazd kolejowy bez zapór', category: 'A' },
  { code: 'A-17', name: 'Dzieci', category: 'A' },
  { code: 'A-29', name: 'Sygnały świetlne', category: 'A' },
  { code: 'A-30', name: 'Inne niebezpieczeństwo', category: 'A' },

  // Zakazu (11)
  { code: 'B-1', name: 'Zakaz ruchu w obu kierunkach', category: 'B' },
  { code: 'B-2', name: 'Zakaz wjazdu', category: 'B' },
  { code: 'B-9', name: 'Zakaz wjazdu rowerów', category: 'B' },
  { code: 'B-20', name: 'STOP', category: 'B' },
  { code: 'B-21', name: 'Zakaz skręcania w lewo', category: 'B' },
  { code: 'B-22', name: 'Zakaz skręcania w prawo', category: 'B' },
  { code: 'B-23', name: 'Zakaz zawracania', category: 'B' },
  { code: 'B-25', name: 'Zakaz wyprzedzania', category: 'B' },
  { code: 'B-33', name: 'Ograniczenie prędkości do 50 km/h', category: 'B' },
  { code: 'B-35', name: 'Zakaz postoju', category: 'B' },
  { code: 'B-36', name: 'Zakaz zatrzymywania się', category: 'B' },

  // Nakazu (6)
  { code: 'C-2', name: 'Nakaz jazdy w prawo za znakiem', category: 'C' },
  { code: 'C-4', name: 'Nakaz jazdy w lewo za znakiem', category: 'C' },
  { code: 'C-5', name: 'Nakaz jazdy prosto', category: 'C' },
  { code: 'C-12', name: 'Ruch okrężny (rondo)', category: 'C' },
  { code: 'C-13', name: 'Droga dla rowerów', category: 'C' },
  { code: 'C-16', name: 'Droga dla pieszych', category: 'C' },

  // Informacyjne (5)
  { code: 'D-1', name: 'Droga z pierwszeństwem', category: 'D' },
  { code: 'D-2', name: 'Koniec drogi z pierwszeństwem', category: 'D' },
  { code: 'D-3', name: 'Droga jednokierunkowa', category: 'D' },
  { code: 'D-6', name: 'Przejście dla pieszych', category: 'D' },
  { code: 'D-18', name: 'Parking', category: 'D' },
];
