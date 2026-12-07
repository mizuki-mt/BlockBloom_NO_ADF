// Small inline vector symbols, independent of character illustration assets.
const paths:Record<string,string>={
 SC01:'M3 5h18M3 12h18M3 19h18',SC02:'M4 4h7v7H4zM13 13h7v7h-7zM13 4h7v7h-7z',SC03:'M3 8h18M3 16h18M8 3v18M16 3v18',SC04:'M3 12h18M9 8l3 4 3-4M9 16l3-4 3 4',SC05:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
 CB01:'M4 18l5-6 4 3 7-10M15 5h5v5',CB02:'M12 3a9 9 0 1 0 9 9M12 6v6l4 2M17 3h4v4',CB03:'M13 2l-8 12h6l-1 8 9-12h-6z',CB04:'M4 5l8 7-8 7M13 5l8 7-8 7',CB05:'M3 17a9 9 0 0 1 18 0M12 17l5-8M6 17h12',
 DS01:'M4 12h5l3-9 3 18 3-9h3',DS02:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M9 9l6 6M15 9l-6 6',DS03:'M12 2v20M2 12h20M5 5l14 14M19 5L5 19',DS04:'M18 7l3-3M16 8l2-5M11 8a7 7 0 1 0 7 7 7 7 0 0 0-7-7z',DS05:'M2 8q4-6 10 0t10 0M2 16q4-6 10 0t10 0',
 BL01:'M8 8h8v8H8z',BL02:'M3 8h8v8H3zM13 8h8v8h-8z',BL03:'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',BL04:'M3 3h7v7H3zM14 3l7 7h-7zM3 14h7v7H3zM14 14h7v7h-7z',BL05:'M3 12h5l3-8 4 16 3-8h3',
 OP01:'M19 9a8 8 0 1 0 1 7M19 3v6h-6',OP02:'M4 16h4l3-8 3 8h6M17 4v6M14 7h6',OP03:'M3 6h4l10 12h4M17 14l4 4-4 4M3 18h4l3-4M14 10l3-4h4M17 2l4 4-4 4',OP04:'M3 3h11v11H3zM17 17h4v4h-4zM14 14l5 5',OP05:'M7 4h10v16H7zM10 2h4M12 8v8M8 12h8',
 SV01:'M12 3l10 18H2zM12 9v5M12 17v1',SV02:'M5 5h14v14H5zM8 8l8 8M16 8l-8 8',SV03:'M20 11a8 8 0 1 0-8 9M20 5v6h-6M16 17h6M19 14v6',SV04:'M4 10h10a6 6 0 0 1 0 12M4 10l6-6M4 10l6 6',SV05:'M12 2l8 4v7c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6'
};
export function abilityIcon(id:string){const path=paths[id]||paths.OP03;return '<span class="symbol symbol-'+id.slice(0,2)+'" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg></span>';}
