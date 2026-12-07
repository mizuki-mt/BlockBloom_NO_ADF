export const characters = [
 {id:'mint',name:'ミント',type:'バランス',unique:'ライン得点+20%',initial:'SC01',tags:['line','placement'],color:'#78cbb2'},
 {id:'sol',name:'ソル',type:'コンボ',unique:'5コンボ到達ごと350点',initial:'CB01',tags:['combo'],color:'#e8ad62'},
 {id:'aqua',name:'アクア',type:'ブラスト',unique:'3ライン以上同時消去で300点',initial:'SC03',tags:['multi','line'],color:'#77b7e3'},
 {id:'iris',name:'アイリス',type:'コントロール',unique:'再抽選1回/ステージ',initial:'OP01',tags:['control','rescue'],color:'#b0a1e9'},
 {id:'rose',name:'ロゼ',type:'デストロイ',unique:'累計5ラインごと追加1マス消去＋250点',initial:'DS01',tags:['clear','multi'],color:'#e996ad'},
];
export type Ability = {id:string;name:string;rarity:'C'|'R'|'E';active:boolean;effects:string[];extra:string;tags:string[];unlock?:string};
const rows: [string,string,'C'|'R'|'E',boolean,string[],string,string?][] = [
['SC01','ラインマスター','C',false,['ライン得点+30%','+50%','+70%'],'2ライン以上さらに+20%'],
['SC02','ブロックマスター','C',false,['配置点+30%','+60%','+90%'],'5マス以上で20点'],
['SC03','マルチブラスト','C',false,['2ライン以上+30%','+50%','+70%'],'3ライン以上さらに+30%'],
['SC04','プレシジョン','R',false,['1ライン+50%','+80%','+110%'],'1ラインで50点'],
['SC05','パーフェクトクリア','E',false,['全消去500点','800点','1200点'],'ステージ初回さらに300点','盤面全消去'],
['CB01','コンボマスター','C',false,['コンボ増分+20%','+35%','+50%'],'猶予+1手'],
['CB02','コンボキープ','C',false,['猶予+1手','+2手','+3手'],'非消去2手以上から継続で100点'],
['CB03','コンボフィーバー','R',false,['5コンボごと150点','250点','400点'],'10コンボごとさらに400点'],
['CB04','クイックスタート','R',false,['2コンボ開始','3コンボ開始','4コンボ開始'],'開始時100点'],
['CB05','オーバードライブ','E',false,['倍率上限2.5','3.0','3.5'],'上限到達でライン得点+20%','10コンボ到達'],
['DS01','チェインブラスト','C',false,['2ライン以上で追加1マス','2マス','3マス'],'1ラインでも1マス'],
['DS02','コーナーブレイク','C',false,['累計4ラインごと角1マス','3ラインごと','2ラインごと'],'2マスに増加'],
['DS03','クロスバースト','R',false,['交差周辺3×3','5×5','7×7'],'実際の追加消去で200点','縦横同時消去'],
['DS04','ボム','R',true,['2×2・1回','3×3・1回','3×3・2回'],'外周2マス追加'],
['DS05','ブロックウェーブ','E',false,['5コンボごと1行','4コンボごと','3コンボごと'],'隣接行2マス追加'],
['BL01','スモールブースト','C',false,['小型ウェイト+15','+30','+45'],'小型配置点+50%'],
['BL02','ミドルブースト','C',false,['中型ウェイト+15','+30','+45'],'中型配置点+50%'],
['BL03','ラージブースト','C',false,['大型ウェイト+10','+20','+30'],'大型配置点+50%'],
['BL04','バラエティ','R',false,['既選択系統×0.7','×0.4','×0.1'],'3系統セット完遂50点'],
['BL05','スマートドロー','E',false,['占有率50%以上で小型+15','+30','+45'],'75%以上さらに+20'],
['OP01','ローテーション','C',true,['90度回転1回','2回','3回'],'初回無料'],
['OP02','オペレーションボーナス','C',false,['操作後のライン+40%','+70%','+100%'],'発動時100点'],
['OP03','リロール','R',true,['再抽選1回','2回','3回'],'1個保持可能'],
['OP04','モーフィング','R',true,['単体へ変形1回','2回','3回'],'2連も選択可','累計大型20個配置'],
['OP05','リチャージ','E',false,['指定能力+1回','+2回','+3回'],'別能力+1回'],
['SV01','ピンチブースト','C',false,['占有率75%以上でライン+30%','+50%','+70%'],'90%以上さらに+30%'],
['SV02','エマージェンシー','C',true,['1マス消去1回','2回','3回'],'隣接1マス追加'],
['SV03','リカバリー','R',false,['自動再抽選1回','2回','3回'],'次回ライン100点'],
['SV04','リワインド','R',true,['配置取消1回','2回','3回'],'次回ライン+20%','1ラン手動能力3回'],
['SV05','ラストスタンド','E',false,['自動1行消去','2行','3行'],'さらに縦1列','Stage 5クリア'],
];
const tags:Record<string,string[]> = {line:'SC01 SC03 SC04 DS01 DS02 DS03'.split(' '),combo:'CB01 CB02 CB03 CB04 CB05 DS05 BL01 SC04'.split(' '),multi:'SC01 SC03 DS01 DS03 BL03'.split(' '),placement:'SC02 BL01 BL02 BL03 BL04 BL05'.split(' '),control:'BL04 BL05 OP01 OP02 OP03 OP04 OP05 DS04 SV02 SV04'.split(' '),rescue:'SV01 SV02 SV03 SV04 SV05 OP03 OP04 DS04 BL05'.split(' '),clear:'SC05 DS01 DS02 DS03 DS04 DS05 SV02 SV05'.split(' ')};
export const abilities:Ability[]=rows.map(([id,name,rarity,active,effects,extra,unlock])=>({id,name,rarity,active,effects,extra,unlock,tags:Object.keys(tags).filter(t=>tags[t].includes(id))}));
export const ability=(id:string)=>abilities.find(a=>a.id===id)!;
export const character=(id:string)=>characters.find(c=>c.id===id)!;
export const difficultyNames=['Normal','Challenge 1','Challenge 2','Challenge 3'];
export const ruleNames={normal:'通常',obstacle:'障害物',limit:'手数制限（60手）',combo:'コンボ特化'};
