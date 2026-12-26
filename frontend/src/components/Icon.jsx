const PATHS = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3',
  plus: 'M12 5v14M5 12h14',
  folder: 'M3 6h6l2 2h10v11H3z',
  check: 'M4 12l5 5L20 6',
  'package-check': 'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10M9 15l2 2 4-4',
  inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5',
  chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  menu: 'M4.5 3.5h3.5a1 1 0 011 1V8a1 1 0 01-1 1H4.5a1 1 0 01-1-1V4.5a1 1 0 011-1zM16 3.5h3.5a1 1 0 011 1V8a1 1 0 01-1 1H16a1 1 0 01-1-1V4.5a1 1 0 011-1zM4.5 15h3.5a1 1 0 011 1v3.5a1 1 0 01-1 1H4.5a1 1 0 01-1-1V16a1 1 0 011-1zM16 15h3.5a1 1 0 011 1v3.5a1 1 0 01-1 1H16a1 1 0 01-1-1V16a1 1 0 011-1z',
  pin: 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  logout: 'M9 4H4v16h5M16 8l4 4-4 4M20 12H9',
  compass: 'M12 3a9 9 0 100 18 9 9 0 000-18zM15.5 8.5l-2 5-5 2 2-5z',
};

export default function Icon({ name }) {
  return (
    <svg className={`icon${name === 'menu' ? ' icon-menu' : ''}`} viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
  );
}
