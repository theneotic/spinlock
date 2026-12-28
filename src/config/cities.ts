import type { CityDef } from '../types';

export interface CityEntry extends CityDef {
  /** Optional normalized X coordinate (0..100) for SVG world map projection */
  mapX?: number;
  /** Optional normalized Y coordinate (0..100) for SVG world map projection */
  mapY?: number;
}

export const MAP_COUNT = 4;
export const CITIES_PER_MAP = 60;
export const TOTAL_CITY_SLOTS = MAP_COUNT * CITIES_PER_MAP;

export const CITIES: CityEntry[] = [
  {
    id: 'new_delhi',
    name: 'New Delhi',
    country: 'India',
    x: 69,
    y: 44,
    mapX: 69,
    mapY: 44,
    places: [
      { name: 'India Gate', landmark: 'arch' },
      { name: 'Qutub Minar', landmark: 'tower' },
      { name: 'Lotus Temple', landmark: 'dome' },
      { name: 'Signature Bridge', landmark: 'bridge' },
      { name: 'Connaught Place', landmark: 'arch' },
      { name: 'Humayun Tomb', landmark: 'dome' },
      { name: 'Red Fort', landmark: 'tower' }
    ]
  },
  {
    id: 'paris',
    name: 'Paris',
    country: 'France',
    x: 49,
    y: 30,
    mapX: 49,
    mapY: 30,
    places: [
      { name: 'Arc de Triomphe', landmark: 'arch' },
      { name: 'Eiffel Tower', landmark: 'tower' },
      { name: 'Sacre-Coeur', landmark: 'dome' },
      { name: 'Pont Alexandre III', landmark: 'bridge' },
      { name: 'Louvre Courtyard', landmark: 'arch' },
      { name: 'Montmartre', landmark: 'dome' },
      { name: 'Pont Neuf', landmark: 'bridge' }
    ]
  },
  {
    id: 'athens',
    name: 'Athens',
    country: 'Greece',
    x: 55,
    y: 37,
    mapX: 55,
    mapY: 37,
    places: [
      { name: 'Hadrian Arch', landmark: 'arch' },
      { name: 'Acropolis', landmark: 'tower' },
      { name: 'Pantheon Rotunda', landmark: 'dome' },
      { name: 'Flisvos Marina Bridge', landmark: 'bridge' },
      { name: 'Plaka', landmark: 'arch' },
      { name: 'Monastiraki', landmark: 'dome' },
      { name: 'Lycabettus Hill', landmark: 'tower' }
    ]
  },
  {
    id: 'stockholm',
    name: 'Stockholm',
    country: 'Sweden',
    x: 53,
    y: 20,
    mapX: 53,
    mapY: 20,
    places: [
      { name: 'Riddarholmen', landmark: 'tower' },
      { name: 'Gamla Stan', landmark: 'arch' },
      { name: 'Avicii Arena', landmark: 'dome' },
      { name: 'Vasterbron', landmark: 'bridge' },
      { name: 'City Hall', landmark: 'tower' },
      { name: 'Djurgarden', landmark: 'bridge' },
      { name: 'Royal Palace', landmark: 'dome' }
    ]
  },
  {
    id: 'lisbon',
    name: 'Lisbon',
    country: 'Portugal',
    x: 45,
    y: 37,
    mapX: 45,
    mapY: 37,
    places: [
      { name: 'Rua Augusta Arch', landmark: 'arch' },
      { name: 'Belem Tower', landmark: 'tower' },
      { name: 'National Pantheon', landmark: 'dome' },
      { name: '25 de Abril Bridge', landmark: 'bridge' },
      { name: 'Alfama', landmark: 'arch' },
      { name: 'Santa Justa Lift', landmark: 'tower' },
      { name: 'Vasco da Gama Bridge', landmark: 'bridge' }
    ]
  },
  {
    id: 'toronto',
    name: 'Toronto',
    country: 'Canada',
    x: 26,
    y: 31,
    mapX: 26,
    mapY: 31,
    places: [
      { name: 'CN Tower', landmark: 'tower' },
      { name: 'Rogers Centre', landmark: 'dome' },
      { name: 'Union Station', landmark: 'arch' },
      { name: 'Humber Bay Bridge', landmark: 'bridge' },
      { name: 'Distillery District', landmark: 'arch' },
      { name: 'Kensington Market', landmark: 'dome' },
      { name: 'Harbourfront', landmark: 'bridge' }
    ]
  },
  {
    id: 'atlanta',
    name: 'Atlanta',
    country: 'United States',
    x: 24,
    y: 39,
    mapX: 24,
    mapY: 39,
    places: [
      { name: 'Millennium Gate', landmark: 'arch' },
      { name: 'Bank of America Plaza', landmark: 'tower' },
      { name: 'State Capitol', landmark: 'dome' },
      { name: 'Jackson Street Bridge', landmark: 'bridge' },
      { name: 'Piedmont Park', landmark: 'arch' },
      { name: 'BeltLine', landmark: 'bridge' },
      { name: 'World of Coca-Cola', landmark: 'dome' }
    ]
  },
  {
    id: 'los_angeles',
    name: 'Los Angeles',
    country: 'United States',
    x: 15,
    y: 38,
    mapX: 15,
    mapY: 38,
    places: [
      { name: 'Hollywood Sign', landmark: 'arch' },
      { name: 'Griffith Observatory', landmark: 'dome' },
      { name: 'US Bank Tower', landmark: 'tower' },
      { name: 'Sixth Street Viaduct', landmark: 'bridge' },
      { name: 'Santa Monica Pier', landmark: 'bridge' },
      { name: 'Beverly Hills', landmark: 'arch' },
      { name: 'Downtown Arts District', landmark: 'tower' }
    ]
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    country: 'Japan',
    x: 86,
    y: 37,
    mapX: 86,
    mapY: 37,
    places: [
      { name: 'Kaminarimon Gate', landmark: 'arch' },
      { name: 'Tokyo Skytree', landmark: 'tower' },
      { name: 'Tokyo Dome', landmark: 'dome' },
      { name: 'Rainbow Bridge', landmark: 'bridge' },
      { name: 'Shibuya Crossing', landmark: 'arch' },
      { name: 'Shinjuku', landmark: 'tower' },
      { name: 'Odaiba Bayfront', landmark: 'bridge' }
    ]
  },
  {
    id: 'taipei',
    name: 'Taipei',
    country: 'Taiwan',
    x: 82,
    y: 45,
    mapX: 82,
    mapY: 45,
    places: [
      { name: 'Taipei 101', landmark: 'tower' },
      { name: 'Liberty Square Arch', landmark: 'arch' },
      { name: 'Chiang Kai-shek Hall', landmark: 'dome' },
      { name: 'Rainbow Bridge', landmark: 'bridge' },
      { name: 'Ximending', landmark: 'arch' },
      { name: 'Beitou', landmark: 'dome' },
      { name: 'Tamsui Wharf', landmark: 'bridge' }
    ]
  },
  {
    id: 'singapore',
    name: 'Singapore',
    country: 'Singapore',
    x: 77,
    y: 57,
    mapX: 77,
    mapY: 57,
    places: [
      { name: 'Cloud Forest', landmark: 'dome' },
      { name: 'Helix Bridge', landmark: 'bridge' },
      { name: 'Marina Bay Sands', landmark: 'tower' },
      { name: 'Merlion Park', landmark: 'arch' },
      { name: 'Gardens by the Bay', landmark: 'dome' },
      { name: 'Henderson Waves', landmark: 'bridge' },
      { name: 'Chinatown', landmark: 'arch' }
    ]
  },
  {
    id: 'auckland',
    name: 'Auckland',
    country: 'New Zealand',
    x: 95,
    y: 78,
    mapX: 95,
    mapY: 78,
    places: [
      { name: 'Sky Tower', landmark: 'tower' },
      { name: 'Harbour Bridge', landmark: 'bridge' },
      { name: 'Auckland Domain', landmark: 'dome' },
      { name: 'Viaduct Harbour', landmark: 'arch' },
      { name: 'Mount Eden', landmark: 'dome' },
      { name: 'Devonport Wharf', landmark: 'bridge' },
      { name: 'Parnell', landmark: 'arch' }
    ]
  },
  {
    id: 'nairobi',
    name: 'Nairobi',
    country: 'Kenya',
    x: 59,
    y: 59,
    mapX: 59,
    mapY: 59,
    places: [
      { name: 'KICC Tower', landmark: 'tower' },
      { name: 'Uhuru Park', landmark: 'arch' },
      { name: 'Bomas of Kenya', landmark: 'dome' },
      { name: 'Waiyaki Way Overpass', landmark: 'bridge' },
      { name: 'Westlands', landmark: 'tower' },
      { name: 'Karen', landmark: 'arch' },
      { name: 'Nairobi Expressway', landmark: 'bridge' }
    ]
  },
  {
    id: 'london',
    name: 'London',
    country: 'United Kingdom',
    x: 47,
    y: 27,
    mapX: 47,
    mapY: 27,
    places: [
      { name: 'Tower Bridge', landmark: 'bridge' },
      { name: 'Big Ben', landmark: 'tower' },
      { name: 'St Paul Cathedral', landmark: 'dome' },
      { name: 'Marble Arch', landmark: 'arch' },
      { name: 'The Shard', landmark: 'tower' },
      { name: 'Millennium Bridge', landmark: 'bridge' },
      { name: 'Covent Garden', landmark: 'dome' }
    ]
  },
  {
    id: 'rome',
    name: 'Rome',
    country: 'Italy',
    x: 51,
    y: 35,
    mapX: 51,
    mapY: 35,
    places: [
      { name: 'Colosseum', landmark: 'arch' },
      { name: 'Pantheon', landmark: 'dome' },
      { name: 'St Peter Basilica', landmark: 'dome' },
      { name: 'Ponte Sant Angelo', landmark: 'bridge' },
      { name: 'Roman Forum', landmark: 'arch' },
      { name: 'Castel Sant Angelo', landmark: 'tower' },
      { name: 'Trastevere', landmark: 'bridge' }
    ]
  },
  {
    id: 'berlin',
    name: 'Berlin',
    country: 'Germany',
    x: 51,
    y: 26,
    mapX: 51,
    mapY: 26,
    places: [
      { name: 'Brandenburg Gate', landmark: 'arch' },
      { name: 'Fernsehturm', landmark: 'tower' },
      { name: 'Reichstag Dome', landmark: 'dome' },
      { name: 'Oberbaum Bridge', landmark: 'bridge' },
      { name: 'Museum Island', landmark: 'dome' },
      { name: 'Alexanderplatz', landmark: 'tower' },
      { name: 'East Side Gallery', landmark: 'arch' }
    ]
  },
  {
    id: 'tbilisi',
    name: 'Tbilisi',
    country: 'Georgia',
    x: 61,
    y: 35,
    mapX: 61,
    mapY: 35,
    places: [
      { name: 'Bridge of Peace', landmark: 'bridge' },
      { name: 'Sameba Cathedral', landmark: 'dome' },
      { name: 'Narikala Fortress', landmark: 'tower' },
      { name: 'Freedom Square', landmark: 'arch' },
      { name: 'Old Tbilisi', landmark: 'dome' },
      { name: 'Mtatsminda Park', landmark: 'tower' },
      { name: 'Abanotubani', landmark: 'arch' }
    ]
  },
  {
    id: 'tel_aviv',
    name: 'Tel Aviv',
    country: 'Israel',
    x: 58,
    y: 41,
    mapX: 58,
    mapY: 41,
    places: [
      { name: 'Azrieli Center', landmark: 'tower' },
      { name: 'Old Jaffa', landmark: 'arch' },
      { name: 'Rabin Square', landmark: 'dome' },
      { name: 'Yarkon Park Bridge', landmark: 'bridge' },
      { name: 'Neve Tzedek', landmark: 'arch' },
      { name: 'Carmel Market', landmark: 'dome' },
      { name: 'Rothschild Boulevard', landmark: 'tower' }
    ]
  },
  {
    id: 'seattle',
    name: 'Seattle',
    country: 'United States',
    x: 15,
    y: 31,
    mapX: 15,
    mapY: 31,
    places: [
      { name: 'Space Needle', landmark: 'tower' },
      { name: 'Fremont Bridge', landmark: 'bridge' },
      { name: 'Chihuly Garden', landmark: 'dome' },
      { name: 'Pike Place Market', landmark: 'arch' },
      { name: 'Ballard Locks', landmark: 'bridge' },
      { name: 'Capitol Hill', landmark: 'arch' },
      { name: 'Pioneer Square', landmark: 'tower' }
    ]
  },
  {
    id: 'cairo',
    name: 'Cairo',
    country: 'Egypt',
    x: 56,
    y: 44,
    mapX: 56,
    mapY: 44,
    places: [
      { name: 'Cairo Citadel', landmark: 'dome' },
      { name: 'Cairo Tower', landmark: 'tower' },
      { name: 'Qasr El Nil Bridge', landmark: 'bridge' },
      { name: 'Bab Zuweila', landmark: 'arch' },
      { name: 'Khan el-Khalili', landmark: 'dome' },
      { name: 'Zamalek', landmark: 'bridge' },
      { name: 'Tahrir Square', landmark: 'arch' }
    ]
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    country: 'India',
    x: 68,
    y: 49,
    mapX: 68,
    mapY: 49,
    places: [
      { name: 'Gateway of India', landmark: 'arch' },
      { name: 'Bandra-Worli Sea Link', landmark: 'bridge' },
      { name: 'Taj Mahal Palace', landmark: 'dome' },
      { name: 'Rajabai Clock Tower', landmark: 'tower' },
      { name: 'Marine Drive', landmark: 'arch' },
      { name: 'Colaba', landmark: 'dome' },
      { name: 'Chhatrapati Terminus', landmark: 'tower' }
    ]
  },
  {
    id: 'istanbul',
    name: 'Istanbul',
    country: 'Turkey',
    x: 57,
    y: 36,
    mapX: 57,
    mapY: 36,
    places: [
      { name: 'Hagia Sophia', landmark: 'dome' },
      { name: 'Galata Tower', landmark: 'tower' },
      { name: 'Bosphorus Bridge', landmark: 'bridge' },
      { name: 'Grand Bazaar Gate', landmark: 'arch' },
      { name: 'Blue Mosque', landmark: 'dome' },
      { name: 'Galata Bridge', landmark: 'bridge' },
      { name: 'Sultanahmet Square', landmark: 'arch' }
    ]
  },
  {
    id: 'dublin',
    name: 'Dublin',
    country: 'Ireland',
    x: 45,
    y: 26,
    mapX: 45,
    mapY: 26,
    places: [
      { name: 'Ha’penny Bridge', landmark: 'bridge' },
      { name: 'The Spire', landmark: 'tower' },
      { name: 'Custom House', landmark: 'dome' },
      { name: 'Fusiliers Arch', landmark: 'arch' },
      { name: 'Temple Bar', landmark: 'arch' },
      { name: 'Samuel Beckett Bridge', landmark: 'bridge' },
      { name: 'Trinity College', landmark: 'dome' }
    ]
  },
  {
    id: 'new_york',
    name: 'New York',
    country: 'United States',
    x: 28,
    y: 35,
    mapX: 28,
    mapY: 35,
    places: [
      { name: 'Empire State Building', landmark: 'tower' },
      { name: 'Brooklyn Bridge', landmark: 'bridge' },
      { name: 'Washington Square Arch', landmark: 'arch' },
      { name: 'Grand Central Terminal', landmark: 'dome' },
      { name: 'Times Square', landmark: 'tower' },
      { name: 'SoHo', landmark: 'arch' },
      { name: 'Manhattan Bridge', landmark: 'bridge' }
    ]
  },
  {
    id: 'mexico_city',
    name: 'Mexico City',
    country: 'Mexico',
    x: 20,
    y: 47,
    mapX: 20,
    mapY: 47,
    places: [
      { name: 'Angel of Independence', landmark: 'tower' },
      { name: 'Palacio de Bellas Artes', landmark: 'dome' },
      { name: 'Monument to Revolution', landmark: 'arch' },
      { name: 'Chapultepec', landmark: 'arch' },
      { name: 'Zocalo', landmark: 'dome' },
      { name: 'Roma Norte', landmark: 'bridge' },
      { name: 'Torre Latinoamericana', landmark: 'tower' }
    ]
  },
  {
    id: 'moscow',
    name: 'Moscow',
    country: 'Russia',
    x: 59,
    y: 24,
    mapX: 59,
    mapY: 24,
    places: [
      { name: 'St Basil Cathedral', landmark: 'dome' },
      { name: 'Ostankino Tower', landmark: 'tower' },
      { name: 'Bolshoi Theatre', landmark: 'arch' },
      { name: 'Patriarshy Bridge', landmark: 'bridge' },
      { name: 'Red Square', landmark: 'arch' },
      { name: 'Kremlin Towers', landmark: 'tower' },
      { name: 'Arbat District', landmark: 'dome' }
    ]
  },
  {
    id: 'hong_kong',
    name: 'Hong Kong',
    country: 'China',
    x: 80,
    y: 46,
    mapX: 80,
    mapY: 46,
    places: [
      { name: 'Victoria Peak', landmark: 'tower' },
      { name: 'Tsing Ma Bridge', landmark: 'bridge' },
      { name: 'Space Museum', landmark: 'dome' },
      { name: 'Tsim Sha Tsui Promenade', landmark: 'arch' },
      { name: 'Central Plaza', landmark: 'tower' },
      { name: 'Mong Kok', landmark: 'arch' },
      { name: 'Stonecutters Bridge', landmark: 'bridge' }
    ]
  },
  {
    id: 'kuala_lumpur',
    name: 'Kuala Lumpur',
    country: 'Malaysia',
    x: 76,
    y: 55,
    mapX: 76,
    mapY: 55,
    places: [
      { name: 'Petronas Towers', landmark: 'tower' },
      { name: 'Saloma Link Bridge', landmark: 'bridge' },
      { name: 'Sultan Abdul Samad', landmark: 'dome' },
      { name: 'Merdeka Square', landmark: 'arch' },
      { name: 'KL Tower', landmark: 'tower' },
      { name: 'Bukit Bintang', landmark: 'arch' },
      { name: 'National Mosque', landmark: 'dome' }
    ]
  },
  {
    id: 'zurich',
    name: 'Zürich',
    country: 'Switzerland',
    x: 50,
    y: 31,
    mapX: 50,
    mapY: 31,
    places: [
      { name: 'Grossmunster', landmark: 'tower' },
      { name: 'Quaibrucke', landmark: 'bridge' },
      { name: 'Fraumunster', landmark: 'dome' },
      { name: 'Bahnhofstrasse', landmark: 'arch' },
      { name: 'Altstadt', landmark: 'arch' },
      { name: 'Munsterbrucke', landmark: 'bridge' },
      { name: 'Lindenhof', landmark: 'tower' }
    ]
  },
  {
    id: 'rio_de_janeiro',
    name: 'Rio de Janeiro',
    country: 'Brazil',
    x: 37,
    y: 67,
    mapX: 37,
    mapY: 67,
    places: [
      { name: 'Arcos da Lapa', landmark: 'arch' },
      { name: 'Sugarloaf Mountain', landmark: 'tower' },
      { name: 'Maracana Stadium', landmark: 'dome' },
      { name: 'Rio-Niteroi Bridge', landmark: 'bridge' },
      { name: 'Copacabana', landmark: 'arch' },
      { name: 'Ipanema', landmark: 'dome' },
      { name: 'Santa Teresa', landmark: 'bridge' }
    ]
  },
  {
    id: 'riyadh',
    name: 'Riyadh',
    country: 'Saudi Arabia',
    x: 61,
    y: 46,
    mapX: 61,
    mapY: 46,
    places: [
      { name: 'Kingdom Centre', landmark: 'tower' },
      { name: 'Al Faisaliah Tower', landmark: 'tower' },
      { name: 'King Fahad Library', landmark: 'dome' },
      { name: 'Wadi Hanifah Bridge', landmark: 'bridge' },
      { name: 'Masmak Fortress', landmark: 'arch' },
      { name: 'Diriyah', landmark: 'arch' },
      { name: 'King Abdullah Financial', landmark: 'dome' }
    ]
  },
  {
    id: 'amsterdam',
    name: 'Amsterdam',
    country: 'Netherlands',
    x: 49,
    y: 26,
    mapX: 49,
    mapY: 26,
    places: [
      { name: 'Magere Brug', landmark: 'bridge' },
      { name: 'Westerkerk', landmark: 'tower' },
      { name: 'Royal Palace', landmark: 'dome' },
      { name: 'Centraal Station', landmark: 'arch' },
      { name: 'Jordaan', landmark: 'bridge' },
      { name: 'Dam Square', landmark: 'arch' },
      { name: 'A’DAM Lookout', landmark: 'tower' }
    ]
  },
  {
    id: 'yerevan',
    name: 'Yerevan',
    country: 'Armenia',
    x: 61,
    y: 37,
    mapX: 61,
    mapY: 37,
    places: [
      { name: 'Cascade Complex', landmark: 'arch' },
      { name: 'Republic Square', landmark: 'dome' },
      { name: 'Yerevan TV Tower', landmark: 'tower' },
      { name: 'Victory Bridge', landmark: 'bridge' },
      { name: 'Opera House', landmark: 'dome' },
      { name: 'Northern Avenue', landmark: 'arch' },
      { name: 'Blue Mosque', landmark: 'tower' }
    ]
  },
  {
    id: 'reykjavik',
    name: 'Reykjavík',
    country: 'Iceland',
    x: 43,
    y: 18,
    mapX: 43,
    mapY: 18,
    places: [
      { name: 'Hallgrimskirkja', landmark: 'tower' },
      { name: 'Perlan', landmark: 'dome' },
      { name: 'Harpa Concert Hall', landmark: 'arch' },
      { name: 'Reykjanes Bridge', landmark: 'bridge' },
      { name: 'Sun Voyager', landmark: 'arch' },
      { name: 'Old Harbour', landmark: 'bridge' },
      { name: 'Grotta Lighthouse', landmark: 'tower' }
    ]
  },
  {
    id: 'warsaw',
    name: 'Warsaw',
    country: 'Poland',
    x: 54,
    y: 26,
    mapX: 54,
    mapY: 26,
    places: [
      { name: 'Palace of Culture', landmark: 'tower' },
      { name: 'Swietokrzyski Bridge', landmark: 'bridge' },
      { name: 'Royal Castle', landmark: 'dome' },
      { name: 'Barbican Gate', landmark: 'arch' },
      { name: 'Old Town Square', landmark: 'arch' },
      { name: 'Lazienki Park', landmark: 'dome' },
      { name: 'Poniatowski Bridge', landmark: 'bridge' }
    ]
  },
  {
    id: 'san_francisco',
    name: 'San Francisco',
    country: 'United States',
    x: 14,
    y: 36,
    mapX: 14,
    mapY: 36,
    places: [
      { name: 'Golden Gate Bridge', landmark: 'bridge' },
      { name: 'Transamerica Pyramid', landmark: 'tower' },
      { name: 'City Hall', landmark: 'dome' },
      { name: 'Palace of Fine Arts', landmark: 'arch' },
      { name: 'Bay Bridge', landmark: 'bridge' },
      { name: 'Coit Tower', landmark: 'tower' },
      { name: 'Chinatown Gate', landmark: 'arch' }
    ]
  },
  {
    id: 'seoul',
    name: 'Seoul',
    country: 'South Korea',
    x: 82,
    y: 35,
    mapX: 82,
    mapY: 35,
    places: [
      { name: 'Gyeongbokgung Gate', landmark: 'arch' },
      { name: 'N Seoul Tower', landmark: 'tower' },
      { name: 'Banpo Bridge', landmark: 'bridge' },
      { name: 'Dongdaemun Design Plaza', landmark: 'dome' },
      { name: 'Lotte World Tower', landmark: 'tower' },
      { name: 'Myeongdong', landmark: 'arch' },
      { name: 'Mapo Bridge', landmark: 'bridge' }
    ]
  },
  {
    id: 'hanoi',
    name: 'Hanoi',
    country: 'Vietnam',
    x: 78,
    y: 47,
    mapX: 78,
    mapY: 47,
    places: [
      { name: 'Long Bien Bridge', landmark: 'bridge' },
      { name: 'Flag Tower of Hanoi', landmark: 'tower' },
      { name: 'Hanoi Opera House', landmark: 'dome' },
      { name: 'Old Quarter Gate', landmark: 'arch' },
      { name: 'Hoan Kiem Lake', landmark: 'arch' },
      { name: 'Turtle Tower', landmark: 'tower' },
      { name: 'Nhat Tan Bridge', landmark: 'bridge' }
    ]
  },
  {
    id: 'perth',
    name: 'Perth',
    country: 'Australia',
    x: 81,
    y: 73,
    mapX: 81,
    mapY: 73,
    places: [
      { name: 'Bell Tower', landmark: 'tower' },
      { name: 'Matagarup Bridge', landmark: 'bridge' },
      { name: 'Perth Arena', landmark: 'dome' },
      { name: 'Elizabeth Quay', landmark: 'arch' },
      { name: 'Kings Park', landmark: 'arch' },
      { name: 'Fremantle', landmark: 'dome' },
      { name: 'Narrows Bridge', landmark: 'bridge' }
    ]
  },
  {
    id: 'buenos_aires',
    name: 'Buenos Aires',
    country: 'Argentina',
    x: 31,
    y: 75,
    mapX: 31,
    mapY: 75,
    places: [
      { name: 'Obelisk', landmark: 'tower' },
      { name: 'Puente de la Mujer', landmark: 'bridge' },
      { name: 'Palace of Congress', landmark: 'dome' },
      { name: 'Plaza de Mayo', landmark: 'arch' },
      { name: 'La Boca', landmark: 'arch' },
      { name: 'Teatro Colon', landmark: 'dome' },
      { name: 'Puerto Madero', landmark: 'bridge' }
    ]
  },
  {
    id: 'cape_town',
    name: 'Cape Town',
    country: 'South Africa',
    x: 54,
    y: 74,
    mapX: 54,
    mapY: 74,
    places: [
      { name: 'V&A Clock Tower', landmark: 'tower' },
      { name: 'Cape Town Stadium', landmark: 'dome' },
      { name: 'Victoria Wharf', landmark: 'arch' },
      { name: 'Chapman Peak Drive', landmark: 'bridge' },
      { name: 'Bo-Kaap', landmark: 'arch' },
      { name: 'Signal Hill', landmark: 'tower' },
      { name: 'Kirstenbosch', landmark: 'dome' }
    ]
  },
  {
    id: 'madrid',
    name: 'Madrid',
    country: 'Spain',
    x: 46,
    y: 36,
    mapX: 46,
    mapY: 36,
    places: [
      { name: 'Puerta de Alcala', landmark: 'arch' },
      { name: 'Royal Palace', landmark: 'dome' },
      { name: 'Torre de Cristal', landmark: 'tower' },
      { name: 'Puente de Toledo', landmark: 'bridge' },
      { name: 'Plaza Mayor', landmark: 'arch' },
      { name: 'Retiro Park', landmark: 'dome' },
      { name: 'Gran Via', landmark: 'tower' }
    ]
  },
  {
    id: 'vienna',
    name: 'Vienna',
    country: 'Austria',
    x: 52,
    y: 30,
    mapX: 52,
    mapY: 30,
    places: [
      { name: 'St Stephen Cathedral', landmark: 'tower' },
      { name: 'Karlskirche', landmark: 'dome' },
      { name: 'Heldenplatz Gate', landmark: 'arch' },
      { name: 'Reichsbrucke', landmark: 'bridge' },
      { name: 'Schonbrunn Palace', landmark: 'arch' },
      { name: 'Belvedere', landmark: 'dome' },
      { name: 'Donauturm', landmark: 'tower' }
    ]
  },
  {
    id: 'prague',
    name: 'Prague',
    country: 'Czechia',
    x: 52,
    y: 28,
    mapX: 52,
    mapY: 28,
    places: [
      { name: 'Charles Bridge', landmark: 'bridge' },
      { name: 'Astronomical Clock', landmark: 'tower' },
      { name: 'Powder Gate', landmark: 'arch' },
      { name: 'St Nicholas Church', landmark: 'dome' },
      { name: 'Old Town Square', landmark: 'arch' },
      { name: 'Petrin Tower', landmark: 'tower' },
      { name: 'Manes Bridge', landmark: 'bridge' }
    ]
  },
  {
    id: 'budapest',
    name: 'Budapest',
    country: 'Hungary',
    x: 53,
    y: 31,
    mapX: 53,
    mapY: 31,
    places: [
      { name: 'Chain Bridge', landmark: 'bridge' },
      { name: 'Parliament Building', landmark: 'dome' },
      { name: 'Fisherman Bastion', landmark: 'tower' },
      { name: 'Heroes Square', landmark: 'arch' },
      { name: 'Liberty Bridge', landmark: 'bridge' },
      { name: 'St Stephen Basilica', landmark: 'dome' },
      { name: 'Buda Castle', landmark: 'arch' }
    ]
  },
  {
    id: 'barcelona',
    name: 'Barcelona',
    country: 'Spain',
    x: 47,
    y: 35,
    mapX: 47,
    mapY: 35,
    places: [
      { name: 'Arc de Triomf', landmark: 'arch' },
      { name: 'Sagrada Familia', landmark: 'tower' },
      { name: 'Gothic Quarter', landmark: 'arch' },
      { name: 'Park Guell', landmark: 'dome' },
      { name: 'Torre Glories', landmark: 'tower' },
      { name: 'Pont del Petroli', landmark: 'bridge' },
      { name: 'Palau Nacional', landmark: 'dome' }
    ]
  },
  {
    id: 'venice',
    name: 'Venice',
    country: 'Italy',
    x: 51,
    y: 33,
    mapX: 51,
    mapY: 33,
    places: [
      { name: 'Rialto Bridge', landmark: 'bridge' },
      { name: 'St Mark Campanile', landmark: 'tower' },
      { name: 'St Mark Basilica', landmark: 'dome' },
      { name: 'Bridge of Sighs', landmark: 'arch' },
      { name: 'Ponte dell’Accademia', landmark: 'bridge' },
      { name: 'Santa Maria della Salute', landmark: 'dome' },
      { name: 'Doge Palace', landmark: 'arch' }
    ]
  },
  {
    id: 'kyoto',
    name: 'Kyoto',
    country: 'Japan',
    x: 84,
    y: 38,
    mapX: 84,
    mapY: 38,
    places: [
      { name: 'Fushimi Inari', landmark: 'arch' },
      { name: 'Kyoto Tower', landmark: 'tower' },
      { name: 'Togetsukyo Bridge', landmark: 'bridge' },
      { name: 'Kinkaku-ji', landmark: 'dome' },
      { name: 'Kiyomizu-dera', landmark: 'tower' },
      { name: 'Gion', landmark: 'arch' },
      { name: 'Nishiki Market', landmark: 'dome' }
    ]
  },
  {
    id: 'osaka',
    name: 'Osaka',
    country: 'Japan',
    x: 84,
    y: 39,
    mapX: 84,
    mapY: 39,
    places: [
      { name: 'Osaka Castle', landmark: 'tower' },
      { name: 'Dotonbori', landmark: 'bridge' },
      { name: 'Tsutenkaku', landmark: 'tower' },
      { name: 'Kuromon Market', landmark: 'arch' },
      { name: 'Kyocera Dome', landmark: 'dome' },
      { name: 'Umeda Sky Building', landmark: 'arch' },
      { name: 'Yodoyabashi Bridge', landmark: 'bridge' }
    ]
  },
  {
    id: 'bangkok',
    name: 'Bangkok',
    country: 'Thailand',
    x: 76,
    y: 51,
    mapX: 76,
    mapY: 51,
    places: [
      { name: 'Wat Arun', landmark: 'tower' },
      { name: 'Grand Palace', landmark: 'dome' },
      { name: 'Rama VIII Bridge', landmark: 'bridge' },
      { name: 'Giant Swing', landmark: 'arch' },
      { name: 'Wat Pho', landmark: 'dome' },
      { name: 'Yaowarat Chinatown', landmark: 'arch' },
      { name: 'MahaNakhon', landmark: 'tower' }
    ]
  },
  {
    id: 'manila',
    name: 'Manila',
    country: 'Philippines',
    x: 82,
    y: 50,
    mapX: 82,
    mapY: 50,
    places: [
      { name: 'Intramuros', landmark: 'arch' },
      { name: 'Manila Cathedral', landmark: 'dome' },
      { name: 'Jones Bridge', landmark: 'bridge' },
      { name: 'Rizal Monument', landmark: 'tower' },
      { name: 'Binondo', landmark: 'arch' },
      { name: 'San Agustin Church', landmark: 'dome' },
      { name: 'Binondo-Intramuros Bridge', landmark: 'bridge' }
    ]
  },
  {
    id: 'jakarta',
    name: 'Jakarta',
    country: 'Indonesia',
    x: 79,
    y: 62,
    mapX: 79,
    mapY: 62,
    places: [
      { name: 'Monas', landmark: 'tower' },
      { name: 'Istiqlal Mosque', landmark: 'dome' },
      { name: 'Selamat Datang Arch', landmark: 'arch' },
      { name: 'Phinisi Bridge', landmark: 'bridge' },
      { name: 'Kota Tua', landmark: 'arch' },
      { name: 'Jakarta Cathedral', landmark: 'tower' },
      { name: 'Ancol Bayfront', landmark: 'dome' }
    ]
  },
  {
    id: 'sydney',
    name: 'Sydney',
    country: 'Australia',
    x: 89,
    y: 74,
    mapX: 89,
    mapY: 74,
    places: [
      { name: 'Opera House', landmark: 'dome' },
      { name: 'Harbour Bridge', landmark: 'bridge' },
      { name: 'Sydney Tower Eye', landmark: 'tower' },
      { name: 'Circular Quay', landmark: 'arch' },
      { name: 'The Rocks', landmark: 'arch' },
      { name: 'Anzac Bridge', landmark: 'bridge' },
      { name: 'Queen Victoria Building', landmark: 'dome' }
    ]
  },
  {
    id: 'melbourne',
    name: 'Melbourne',
    country: 'Australia',
    x: 88,
    y: 77,
    mapX: 88,
    mapY: 77,
    places: [
      { name: 'Flinders Street Station', landmark: 'dome' },
      { name: 'Eureka Tower', landmark: 'tower' },
      { name: 'Princes Bridge', landmark: 'bridge' },
      { name: 'Shrine of Remembrance', landmark: 'arch' },
      { name: 'Federation Square', landmark: 'arch' },
      { name: 'Webb Bridge', landmark: 'bridge' },
      { name: 'Royal Exhibition', landmark: 'dome' }
    ]
  },
  {
    id: 'vancouver',
    name: 'Vancouver',
    country: 'Canada',
    x: 16,
    y: 30,
    mapX: 16,
    mapY: 30,
    places: [
      { name: 'Lions Gate Bridge', landmark: 'bridge' },
      { name: 'Vancouver Lookout', landmark: 'tower' },
      { name: 'Science World', landmark: 'dome' },
      { name: 'Gastown Steam Clock', landmark: 'arch' },
      { name: 'Capilano Bridge', landmark: 'bridge' },
      { name: 'Canada Place', landmark: 'dome' },
      { name: 'Stanley Park', landmark: 'arch' }
    ]
  },
  {
    id: 'chicago',
    name: 'Chicago',
    country: 'United States',
    x: 24,
    y: 34,
    mapX: 24,
    mapY: 34,
    places: [
      { name: 'Willis Tower', landmark: 'tower' },
      { name: 'Cloud Gate', landmark: 'dome' },
      { name: 'DuSable Bridge', landmark: 'bridge' },
      { name: 'Millennium Park', landmark: 'arch' },
      { name: 'Navy Pier', landmark: 'bridge' },
      { name: 'John Hancock Center', landmark: 'tower' },
      { name: 'Art Institute', landmark: 'arch' }
    ]
  },
  {
    id: 'miami',
    name: 'Miami',
    country: 'United States',
    x: 26,
    y: 44,
    mapX: 26,
    mapY: 44,
    places: [
      { name: 'Freedom Tower', landmark: 'tower' },
      { name: 'Rickenbacker Causeway', landmark: 'bridge' },
      { name: 'Bayside Marketplace', landmark: 'arch' },
      { name: 'Vizcaya Museum', landmark: 'dome' },
      { name: 'South Beach', landmark: 'arch' },
      { name: 'Venetian Causeway', landmark: 'bridge' },
      { name: 'Brickell City Centre', landmark: 'tower' }
    ]
  },
  {
    id: 'lima',
    name: 'Lima',
    country: 'Peru',
    x: 27,
    y: 62,
    mapX: 27,
    mapY: 62,
    places: [
      { name: 'Plaza Mayor', landmark: 'arch' },
      { name: 'Bridge of Sighs', landmark: 'bridge' },
      { name: 'Lima Cathedral', landmark: 'tower' },
      { name: 'Basilica of San Francisco', landmark: 'dome' },
      { name: 'Miraflores', landmark: 'arch' },
      { name: 'Barranco', landmark: 'bridge' },
      { name: 'Larco Museum', landmark: 'dome' }
    ]
  },
  {
    id: 'bogota',
    name: 'Bogotá',
    country: 'Colombia',
    x: 28,
    y: 55,
    mapX: 28,
    mapY: 55,
    places: [
      { name: 'Monserrate', landmark: 'tower' },
      { name: 'Plaza Bolivar', landmark: 'arch' },
      { name: 'Primatial Cathedral', landmark: 'dome' },
      { name: 'La Candelaria', landmark: 'arch' },
      { name: 'Torre Colpatria', landmark: 'tower' },
      { name: 'Gold Museum', landmark: 'dome' },
      { name: 'Simon Bolivar Park', landmark: 'bridge' }
    ]
  },
  {
    id: 'santiago',
    name: 'Santiago',
    country: 'Chile',
    x: 29,
    y: 74,
    mapX: 29,
    mapY: 74,
    places: [
      { name: 'Gran Torre Santiago', landmark: 'tower' },
      { name: 'Plaza de Armas', landmark: 'arch' },
      { name: 'Metropolitan Cathedral', landmark: 'dome' },
      { name: 'Puente Pio Nono', landmark: 'bridge' },
      { name: 'Cerro San Cristobal', landmark: 'tower' },
      { name: 'La Moneda Palace', landmark: 'arch' },
      { name: 'Bellavista', landmark: 'bridge' }
    ]
  }
];

export function getCitySlotMeta(slotIndex: number): {
  cityNumber: number;
  mapNumber: number;
  indexInMap: number;
  city: (typeof CITIES)[number];
} {
  const safeSlot = ((slotIndex % TOTAL_CITY_SLOTS) + TOTAL_CITY_SLOTS) % TOTAL_CITY_SLOTS;
  const mapIndex = Math.floor(safeSlot / CITIES_PER_MAP);
  const indexInMap = safeSlot % CITIES_PER_MAP;
  return {
    cityNumber: safeSlot + 1,
    mapNumber: mapIndex + 1,
    indexInMap,
    city: CITIES[indexInMap % CITIES.length]
  };
}
