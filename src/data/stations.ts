export type BouleRole = 'target' | 'obstacle' | 'jack' | 'jack-obstacle';

export interface BallSpec {
  id: string;
  role: BouleRole;
  x: number; // meters relative to court center
  z: number; // meters relative to TARGET_ORIGIN_Z (0.0)
  label?: string;
}

export type DiagramType =
  | 'pendulum'
  | 'shoulder-align'
  | 'high-arc'
  | 'lob-35-45'
  | 'parabola-30-45'
  | 'pyramid-arc'
  | 'spot-avoid-jack'
  | 'mixed-3-r-to-l'
  | 'mixed-3-l-to-r'
  | 'cut-angle-backspin';

export interface SubStageConfig {
  id: string;
  title: string;
  description: string;
  diagramSymbol?: string;
  activeTargetIds: string[]; // IDs of primary target balls for this stage
  forbiddenBallIds: string[]; // IDs of obstacle/jack balls that must NOT be hit
  recommendedAngle: number;
  recommendedPowerOffset: number; // adjustment relative to baseline distance power
  recommendedBackspin?: boolean;
  customBalls?: BallSpec[]; // optional stage-specific override (e.g. Station 4 obstacle swap)
}

export interface StationConfig {
  id: number;
  code: string;
  title: string; // Exact banner title from source image
  headline: string; // Exact top-left headline from source image
  originalImage: string; // Local workspace asset path
  objectiveTitle: string;
  objectiveBullets: string[];
  techniqueTitle: string;
  techniqueDiagram: DiagramType;
  techniqueBullets: string[];
  procedureTitle: string;
  procedureSteps: SubStageConfig[];
  tipsTitle: string;
  tipsHighlightPill: string;
  tipsBlocks: {
    heading?: string;
    pill?: string;
    body: string;
  }[];
  supportedDistances: number[];
  defaultDistance: number;
  targetBalls: BallSpec[];
  repetitions: string | null; // null => "รอข้อมูลจากผู้สอน"
  evaluationCriteria: string | null; // null => "รอข้อมูลจากผู้สอน"
  requiresAvoidance: boolean;
  defaultAngle: number;
  defaultBackspin: boolean;
}

export const WAITING_FOR_INSTRUCTOR_TEXT = 'รอข้อมูลจากผู้สอน';

export const STATIONS: StationConfig[] = [
  {
    id: 1,
    code: '01',
    title: 'ฐานที่ 1: การตีลูกเดี่ยวปรับระยะทาง',
    headline: 'ฝึกตีลูกเดี่ยว ปรับระยะทาง 6 - 10 เมตร',
    originalImage: '/assets/aistudio/1_0b77ea95.png',
    objectiveTitle: 'เป้าหมายการฝึกซ้อม',
    objectiveBullets: [
      'ฝึกคุมน้ำหนักมือ สายตา และความแม่นยำในการยิงลูกเดี่ยว',
      'โดยขยับระยะจากใกล้ไปไกล (6 - 10 เมตร) เพื่อให้ร่างกายจดจำจังหวะได้แม่นยำ',
    ],
    techniqueTitle: 'เทคนิคปล่อยลูกให้แม่นยำ',
    techniqueDiagram: 'pendulum',
    techniqueBullets: [
      'ดึงแขนไปด้านหลังอย่างผ่อนคลาย ไม่เกร็งไหล่ ย่อเข่าแล้วยืดตัวขึ้น',
      'ปล่อยลูกระดับอก หงายมือใช้นิ้วชี้สะกิดปลายนิ้วเพื่อให้ลูกลอยโค้งลงเป้าหมาย',
    ],
    procedureTitle: 'ท่าทาง 3 ขั้นตอนง่ายๆ',
    procedureSteps: [
      {
        id: 's1-step1',
        title: '1. ตั้งท่า',
        description: 'ยืนเหยียบเส้น 10m ทรงตัวมั่นคง สายตามองตรงไปที่ลูกเป้าหมาย',
        activeTargetIds: ['s1-t1'],
        forbiddenBallIds: [],
        recommendedAngle: 32,
        recommendedPowerOffset: 0,
      },
      {
        id: 's1-step2',
        title: '2. ง้างแขน',
        description: 'วาดแขนไปด้านหลังอย่างผ่อนคลายเป็นจังหวะสม่ำเสมอ',
        activeTargetIds: ['s1-t1'],
        forbiddenBallIds: [],
        recommendedAngle: 32,
        recommendedPowerOffset: 0,
      },
      {
        id: 's1-step3',
        title: '3. ปล่อยลูก',
        description: 'ยืดตัวขึ้น หงายมือถือลูกเปตองปล่อยออกไปข้างหน้า',
        activeTargetIds: ['s1-t1'],
        forbiddenBallIds: [],
        recommendedAngle: 32,
        recommendedPowerOffset: 0,
      },
    ],
    tipsTitle: 'เคล็ดลับคุมน้ำหนักตามระยะทาง',
    tipsHighlightPill: 'คุมทิศทางให้ตรง · เพิ่มวงง้างแขน & ส่งแรงจากขา',
    tipsBlocks: [
      {
        heading: 'ระยะใกล้ (6 - 7 เมตร)',
        pill: 'คุมทิศทางให้ตรง',
        body: 'ปล่อยลูกสบายๆ เป็นธรรมชาติ ไม่ต้องเค้นแรงแขน',
      },
      {
        heading: 'ระยะไกล (8 - 10 เมตร)',
        pill: 'เพิ่มวงง้างแขน & ส่งแรงจากขา',
        body: 'ง้างแขนให้กว้างขึ้นเล็กน้อย และใช้แรงยืดจากขาและลำตัวช่วยส่งลูก',
      },
    ],
    supportedDistances: [10, 9, 8, 7, 6],
    defaultDistance: 10,
    targetBalls: [{ id: 's1-t1', role: 'target', x: 0, z: 0, label: 'เป้าหมายเดี่ยว' }],
    repetitions: null,
    evaluationCriteria: null,
    requiresAvoidance: false,
    defaultAngle: 32,
    defaultBackspin: false,
  },
  {
    id: 2,
    code: '02',
    title: 'ฐานที่ 2: ตีลูกฐาน 3 ลูกสลับลำดับ',
    headline: 'ฝึกกวาดสายตา คุมแนวไหล่ ยิงสลับ 3 เป้าหมาย',
    originalImage: '/assets/aistudio/2_ebad853f.png',
    objectiveTitle: 'เป้าหมายการฝึกซ้อม',
    objectiveBullets: [
      'ฝึกเปลี่ยนจุดกวาดสายตา คุมระนาบไหล่',
      'และปรับทิศทางวงแกว่งแขนให้ตรงเป้าหมายเมื่อต้องยิงเป้า 3 ลูกที่วางเรียงหน้ากระดาน',
    ],
    techniqueTitle: 'เทคนิคคุมแนวไหล่และสายตา',
    techniqueDiagram: 'shoulder-align',
    techniqueBullets: [
      'ปรับระนาบไหล่ให้ขนานกับลูกเป้าหมายที่จะยิง',
      'ตรึงสายตามองตรงกลางลูกเป้าหมายทีละลูกก่อนง้างแขน',
      'เหวี่ยงแขนตรงตามแนวสายตา',
    ],
    procedureTitle: '3 ลำดับสถานีการยิง',
    procedureSteps: [
      {
        id: 's2-step1',
        title: 'สถานีที่ 1',
        description: 'ยิงลูกตรงกลาง → แล้วตามด้วยลูกทางซ้าย',
        activeTargetIds: ['s2-center', 's2-left'],
        forbiddenBallIds: [],
        recommendedAngle: 33,
        recommendedPowerOffset: 0,
      },
      {
        id: 's2-step2',
        title: 'สถานีที่ 2',
        description: 'ยิงเรียงลำดับจากขวาไปซ้าย (ขวา → กลาง → ซ้าย)',
        activeTargetIds: ['s2-right', 's2-center', 's2-left'],
        forbiddenBallIds: [],
        recommendedAngle: 33,
        recommendedPowerOffset: 0,
      },
      {
        id: 's2-step3',
        title: 'สถานีที่ 3',
        description: 'ยิงเรียงลำดับจากซ้ายไปขวา (ซ้าย → กลาง → ขวา)',
        activeTargetIds: ['s2-left', 's2-center', 's2-right'],
        forbiddenBallIds: [],
        recommendedAngle: 33,
        recommendedPowerOffset: 0,
      },
    ],
    tipsTitle: 'เคล็ดลับปรับมุมยืนและระนาบไหล่',
    tipsHighlightPill: 'ขยับทิศทางด้วยการหมุนเท้า & ไหล่',
    tipsBlocks: [
      {
        pill: 'ขยับทิศทางด้วยการหมุนเท้า & ไหล่',
        body: 'เมื่อเปลี่ยนเป้าหมาย ให้ปรับมุมยืนและระนาบไหล่ใหม่ทุกครั้ง ห้ามใช้วิธีเบี่ยงเฉพาะแขนเพราะจะทำให้วงแกว่งเบี้ยวออกข้าง',
      },
    ],
    supportedDistances: [10, 9, 8, 7, 6],
    defaultDistance: 10,
    targetBalls: [
      { id: 's2-left', role: 'target', x: -0.65, z: 0, label: 'ลูกซ้าย' },
      { id: 's2-center', role: 'target', x: 0, z: 0, label: 'ลูกกลาง' },
      { id: 's2-right', role: 'target', x: 0.65, z: 0, label: 'ลูกขวา' },
    ],
    repetitions: null,
    evaluationCriteria: null,
    requiresAvoidance: false,
    defaultAngle: 33,
    defaultBackspin: false,
  },
  {
    id: 3,
    code: '03',
    title: 'ฐานที่ 3: ตีลูกคู่ติดกัน / ยิงคัดเลือก',
    headline: 'ฝึกยิงคัดเลือก คุมจุดตก คัดลูกติดไร้ฟาวล์',
    originalImage: '/assets/aistudio/3_a4a5c330.png',
    objectiveTitle: 'เป้าหมายการฝึกซ้อม',
    objectiveBullets: [
      'ฝึกความแม่นยำในการยิงคัดเลือกเป้าหมายเฉพาะลูก (Tir au Fer) จากกลุ่มลูกเหล็กที่แตะติดกัน',
      'โดยควบคุมจุดตกและการถ่ายทอดแรงชนไม่ให้กระทบโดนลูกข้างเคียง',
    ],
    techniqueTitle: 'เทคนิคคุมจุดตกและวิถีโค้ง',
    techniqueDiagram: 'high-arc',
    techniqueBullets: [
      'ยิงลูกวิถีโค้งสูงเล็งกดลงบนจุดศูนย์กลางมวลของลูกเป้าหมายโดยตรง (Plein Fer)',
      'เพื่อให้เกิดการหยุดแทนที่และถ่ายแรงส่งลูกเป้าหมายกระเด็นออกโดยไม่สะท้อนโดนลูกติด',
    ],
    procedureTitle: 'ลำดับการฝึกยิงคัดเลือก',
    procedureSteps: [
      {
        id: 's3-left',
        title: 'คู่ซ้าย',
        description: 'ยิงคัดเลือกเฉพาะลูกเป้าหมายในคู่ซ้าย',
        activeTargetIds: ['s3-l-target'],
        forbiddenBallIds: ['s3-l-obs'],
        recommendedAngle: 38,
        recommendedPowerOffset: 2,
      },
      {
        id: 's3-center',
        title: 'คู่กลาง',
        description: 'ยิงคัดเลือกเฉพาะลูกเป้าหมายในคู่กลาง',
        activeTargetIds: ['s3-c-target'],
        forbiddenBallIds: ['s3-c-obs'],
        recommendedAngle: 38,
        recommendedPowerOffset: 2,
      },
      {
        id: 's3-right',
        title: 'คู่ขวา',
        description: 'ยิงคัดเลือกเฉพาะลูกเป้าหมายในคู่ขวา',
        activeTargetIds: ['s3-r-target'],
        forbiddenBallIds: ['s3-r-obs'],
        recommendedAngle: 38,
        recommendedPowerOffset: 2,
      },
    ],
    tipsTitle: 'เคล็ดลับยิงคัดลูกติดให้สำเร็จ',
    tipsHighlightPill: 'เล็งจุดปะทะ & ตรึงสายตาที่จุดตก',
    tipsBlocks: [
      {
        pill: 'เล็งจุดปะทะ & ตรึงสายตาที่จุดตก',
        body: 'เพ่งสายตาที่จุดกลางลูกเป้าหมายอย่างตั้งใจ และใช้วิธีเหวี่ยงแขนปล่อยลูกลอยโค้งกดลงมาจากมุมสูงเพื่อลดโอกาสที่ลูกยิงจะแฉลบไปโดนลูกคู่ติด',
      },
    ],
    supportedDistances: [10, 9, 8, 7, 6],
    defaultDistance: 10,
    targetBalls: [
      { id: 's3-l-target', role: 'target', x: -0.92, z: 0, label: 'เป้าซ้าย' },
      { id: 's3-l-obs', role: 'obstacle', x: -0.78, z: 0, label: 'ลูกติดซ้าย' },
      { id: 's3-c-target', role: 'target', x: -0.07, z: 0, label: 'เป้ากลาง' },
      { id: 's3-c-obs', role: 'obstacle', x: 0.07, z: 0, label: 'ลูกติดกลาง' },
      { id: 's3-r-target', role: 'target', x: 0.78, z: 0, label: 'เป้าขวา' },
      { id: 's3-r-obs', role: 'obstacle', x: 0.92, z: 0, label: 'ลูกติดขวา' },
    ],
    repetitions: null,
    evaluationCriteria: null,
    requiresAvoidance: true,
    defaultAngle: 38,
    defaultBackspin: false,
  },
  {
    id: 4,
    code: '04',
    title: 'ฐานที่ 4: ตีลูกฐานซ้อน',
    headline: 'ฝึกยิงคัดลูกบน ยิงข้ามอุปสรรค คุมจุดตกโด่ง',
    originalImage: '/assets/aistudio/4_3be48c0d.png',
    objectiveTitle: 'เป้าหมายการฝึกซ้อม',
    objectiveBullets: [
      'ฝึกการยิงข้ามลูกอุปสรรคด้านหน้าเพื่อคัดเฉพาะลูกเป้าหมายด้านหลัง (Tir à la Sautée)',
      'โดยไม่ชนโดนลูกอุปสรรคด้านหน้า',
    ],
    techniqueTitle: 'เทคนิคคุมมุมปล่อยวิถีโค้งสูง',
    techniqueDiagram: 'lob-35-45',
    techniqueBullets: [
      'เพิ่มมุมปล่อยลูกระดับสายตา (35°–45°) ส่งลูกลอยโด่งข้ามลูกอุปสรรคด้านหน้า',
      'ตกลงกดทับบนลูกเป้าหมายด้านหลังโดยตรง',
    ],
    procedureTitle: '2 รูปแบบสถานีฝึกยิง',
    procedureSteps: [
      {
        id: 's4-steel',
        title: 'สถานีที่ 1 (ตีลูกบนเหล็ก)',
        description: 'ยิงคัดลูกเปตองเป้าหมายที่วางซ้อนอยู่ด้านหลังลูกเหล็กอุปสรรค',
        activeTargetIds: ['s4-l-back', 's4-c-back', 's4-r-back'],
        forbiddenBallIds: ['s4-l-front', 's4-c-front', 's4-r-front'],
        recommendedAngle: 42,
        recommendedPowerOffset: 3,
      },
      {
        id: 's4-jack',
        title: 'สถานีที่ 2 (ตีลูกบนเป้า)',
        description: 'ยิงคัดลูกเปตองเป้าหมายที่วางซ้อนอยู่ด้านหลังลูกแก่นไม้',
        activeTargetIds: ['s4-l-back', 's4-c-back', 's4-r-back'],
        forbiddenBallIds: ['s4-l-front-j', 's4-c-front-j', 's4-r-front-j'],
        recommendedAngle: 42,
        recommendedPowerOffset: 3,
        customBalls: [
          { id: 's4-l-front-j', role: 'jack-obstacle', x: -0.75, z: 0.25, label: 'แก่นหน้าซ้าย' },
          { id: 's4-l-back', role: 'target', x: -0.75, z: -0.15, label: 'เป้าหลังซ้าย' },
          { id: 's4-c-front-j', role: 'jack-obstacle', x: 0, z: 0.25, label: 'แก่นหน้ากลาง' },
          { id: 's4-c-back', role: 'target', x: 0, z: -0.15, label: 'เป้าหลังกลาง' },
          { id: 's4-r-front-j', role: 'jack-obstacle', x: 0.75, z: 0.25, label: 'แก่นหน้าขวา' },
          { id: 's4-r-back', role: 'target', x: 0.75, z: -0.15, label: 'เป้าหลังขวา' },
        ],
      },
    ],
    tipsTitle: 'เคล็ดลับยิงข้ามลูกหน้า',
    tipsHighlightPill: 'ง้างแขนกว้าง & ยืดตัวส่งแรงจากขา',
    tipsBlocks: [
      {
        pill: 'ง้างแขนกว้าง & ยืดตัวส่งแรงจากขา',
        body: 'ง้างแขนไปด้านหลังให้กว้างขึ้น และใช้แรงยืดขาส่งลูกขึ้นในแนวตั้งเพื่อสร้างวิถีโค้งย้อยลงทับลูกหลังได้อย่างแม่นยำ',
      },
    ],
    supportedDistances: [10, 9, 8, 7, 6],
    defaultDistance: 10,
    targetBalls: [
      { id: 's4-l-front', role: 'obstacle', x: -0.75, z: 0.24, label: 'อุปสรรคหน้าซ้าย' },
      { id: 's4-l-back', role: 'target', x: -0.75, z: -0.16, label: 'เป้าหลังซ้าย' },
      { id: 's4-c-front', role: 'obstacle', x: 0, z: 0.24, label: 'อุปสรรคหน้ากลาง' },
      { id: 's4-c-back', role: 'target', x: 0, z: -0.16, label: 'เป้าหลังกลาง' },
      { id: 's4-r-front', role: 'obstacle', x: 0.75, z: 0.24, label: 'อุปสรรคหน้าขวา' },
      { id: 's4-r-back', role: 'target', x: 0.75, z: -0.16, label: 'เป้าหลังขวา' },
    ],
    repetitions: null,
    evaluationCriteria: null,
    requiresAvoidance: true,
    defaultAngle: 42,
    defaultBackspin: false,
  },
  {
    id: 5,
    code: '05',
    title: 'ฐานที่ 5: ตีลูกเป้าเดี่ยว / ยิงแก่น',
    headline: 'ฝึกตีลูกบนเหล็ก และตีลูกบนเป้า ข้ามอุปสรรคแม่นยำ',
    originalImage: '/assets/aistudio/5_64d90d70.png',
    objectiveTitle: 'เป้าหมายการฝึกซ้อม',
    objectiveBullets: [
      'ฝึกการยิงลูกโด่งข้ามสิ่งกีดขวางด้านหน้า',
      'ทั้งแบบมีลูกเหล็กบัง (ฝั่งซ้าย) และลูกเป้าบัง (ฝั่งขวา) เพื่อตีคัดลูกเหล็กด้านหลังให้แม่นยำโดยไม่กระทบลูกหน้า',
    ],
    techniqueTitle: 'เทคนิคตีลูกบนข้ามอุปสรรค',
    techniqueDiagram: 'parabola-30-45',
    techniqueBullets: [
      'เพิ่มมุมปล่อยลูกให้สูงขึ้นเป็นวิถีโค้งพาราโบลา (30°–45°)',
      'ใช้แรงส่งจากการยืดขาลำตัวช่วยส่งลูกลอยข้ามลูกหน้าลงกดทับลูกเป้าหมายด้านหลังโดยตรง',
    ],
    procedureTitle: 'รูปแบบการฝึกตีลูกบน 2 ฝั่ง',
    procedureSteps: [
      {
        id: 's5-left',
        title: '1. ตีลูกบนเหล็ก (ฝั่งซ้าย)',
        description: 'ลูกเหล็กอุปสรรค 3 ลูก บังหน้าลูกเป้าหมาย 3 ลูก ฝึกยิงข้ามลูกเหล็กหน้า',
        activeTargetIds: ['s5-l-b1', 's5-l-b2', 's5-l-b3'],
        forbiddenBallIds: ['s5-l-f1', 's5-l-f2', 's5-l-f3'],
        recommendedAngle: 40,
        recommendedPowerOffset: 2,
      },
      {
        id: 's5-right',
        title: '2. ตีลูกบนเป้า (ฝั่งขวา)',
        description: 'ลูกเป้า/แก่น 3 ลูก บังหน้าลูกเป้าหมาย 3 ลูก ฝึกยิงข้ามลูกเป้าไม่ให้โดนแก่น',
        activeTargetIds: ['s5-r-b1', 's5-r-b2', 's5-r-b3'],
        forbiddenBallIds: ['s5-r-j1', 's5-r-j2', 's5-r-j3'],
        recommendedAngle: 40,
        recommendedPowerOffset: 2,
      },
    ],
    tipsTitle: 'เคล็ดลับคุมจุดตก ไม่โดนลูกหน้า',
    tipsHighlightPill: 'จ้องลูกหลัง & ปล่อยลูกวิถีสูง',
    tipsBlocks: [
      {
        pill: 'จ้องลูกหลัง & ปล่อยลูกวิถีสูง',
        body: 'ตรึงสายตาที่จุดกึ่งกลางของลูกเป้าหมายแถวหลังตลอดเวลา ง้างแขนให้กว้างและปล่อยลูกในจังหวะแขนยกขึ้น',
      },
    ],
    supportedDistances: [10, 9, 8, 7, 6],
    defaultDistance: 10,
    targetBalls: [
      // Left side: 3 steel obstacles blocking 3 rear steel targets
      { id: 's5-l-f1', role: 'obstacle', x: -1.05, z: 0.24, label: 'เหล็กบัง 1' },
      { id: 's5-l-f2', role: 'obstacle', x: -0.72, z: 0.24, label: 'เหล็กบัง 2' },
      { id: 's5-l-f3', role: 'obstacle', x: -0.39, z: 0.24, label: 'เหล็กบัง 3' },
      { id: 's5-l-b1', role: 'target', x: -1.05, z: -0.18, label: 'เป้าซ้าย 1' },
      { id: 's5-l-b2', role: 'target', x: -0.72, z: -0.18, label: 'เป้าซ้าย 2' },
      { id: 's5-l-b3', role: 'target', x: -0.39, z: -0.18, label: 'เป้าซ้าย 3' },
      // Right side: 3 wooden jacks blocking 3 rear steel targets
      { id: 's5-r-j1', role: 'jack-obstacle', x: 0.39, z: 0.24, label: 'แก่นบัง 1' },
      { id: 's5-r-j2', role: 'jack-obstacle', x: 0.72, z: 0.24, label: 'แก่นบัง 2' },
      { id: 's5-r-j3', role: 'jack-obstacle', x: 1.05, z: 0.24, label: 'แก่นบัง 3' },
      { id: 's5-r-b1', role: 'target', x: 0.39, z: -0.18, label: 'เป้าขวา 1' },
      { id: 's5-r-b2', role: 'target', x: 0.72, z: -0.18, label: 'เป้าขวา 2' },
      { id: 's5-r-b3', role: 'target', x: 1.05, z: -0.18, label: 'เป้าขวา 3' },
    ],
    repetitions: null,
    evaluationCriteria: null,
    requiresAvoidance: true,
    defaultAngle: 40,
    defaultBackspin: false,
  },
  {
    id: 6,
    code: '06',
    title: 'ฐานที่ 6: ตีลูกฐานสามเหลี่ยม/ปิรามิด',
    headline: 'ฝึกยิงข้ามฐาน คุมจุดตกแม่นยำ 6 - 10 เมตร',
    originalImage: '/assets/aistudio/6_e804f17e.png',
    objectiveTitle: 'เป้าหมายการฝึกซ้อม',
    objectiveBullets: [
      'ฝึกยิงคัดเลือกเป้าหมายที่อยู่ลึกเข้าไปด้านในกลุ่มลูก',
      '(ฐานสามเหลี่ยม 6 ลูก) โดยควบคุมจุดตกและวิถีโค้งไม่ให้โดนลูกแถวหน้า',
    ],
    techniqueTitle: 'เทคนิคมุมปล่อยวิถีโค้ง',
    techniqueDiagram: 'pyramid-arc',
    techniqueBullets: [
      'เพิ่มมุมปล่อยลูกให้ลอยโค้งสูงกว่าปกติเล็กน้อย',
      'ใช้แรงยืดจากขาและลำตัวช่วยส่งลูก (Catapult Effect)',
      'เพื่อตกลงบนเป้าหมายโดยตรง (Tir au Fer)',
    ],
    procedureTitle: '2 ลำดับการฝึกยิงฐานสามเหลี่ยม',
    procedureSteps: [
      {
        id: 's6-apex',
        title: '1. ตีลูกบนสุด',
        description: 'เล็งยิงข้ามแถวหน้าและแถวกลาง ไปตีเฉพาะลูกยอดปิรามิด 1 ลูกด้านบนสุด',
        activeTargetIds: ['s6-apex'],
        forbiddenBallIds: ['s6-f1', 's6-f2', 's6-f3', 's6-m1', 's6-m2'],
        recommendedAngle: 43,
        recommendedPowerOffset: 4,
      },
      {
        id: 's6-mid',
        title: '2. ตีลูกแถวกลาง',
        description: 'เล็งยิงข้ามลูกแถวล่าง 3 ลูก ไปตีเฉพาะลูกในแถวกลาง (2 ลูก)',
        activeTargetIds: ['s6-m1', 's6-m2'],
        forbiddenBallIds: ['s6-f1', 's6-f2', 's6-f3'],
        recommendedAngle: 41,
        recommendedPowerOffset: 2,
      },
    ],
    tipsTitle: 'เคล็ดลับคุมระยะและสายตา',
    tipsHighlightPill: 'จ้องจุดกลางลูกเป้าหมาย & ปล่อยลูกมุมสูง',
    tipsBlocks: [
      {
        pill: 'จ้องจุดกลางลูกเป้าหมาย & ปล่อยลูกมุมสูง',
        body: 'ตรึงสายตาไว้ที่จุดศูนย์กลางของลูกเป้าหมายจนกว่าลูกจะปะทะ ง้างแขนผ่อนคลายและปล่อยลูกระดับสายตาเพื่อให้ลูกลงตรงเป้าโดยไม่เฉียดลูกแถวหน้า',
      },
    ],
    supportedDistances: [10, 9, 8, 7, 6],
    defaultDistance: 10,
    targetBalls: [
      // Front row (3)
      { id: 's6-f1', role: 'obstacle', x: -0.44, z: 0.34, label: 'แถวหน้าซ้าย' },
      { id: 's6-f2', role: 'obstacle', x: 0, z: 0.34, label: 'แถวหน้ากลาง' },
      { id: 's6-f3', role: 'obstacle', x: 0.44, z: 0.34, label: 'แถวหน้าขวา' },
      // Middle row (2)
      { id: 's6-m1', role: 'target', x: -0.22, z: 0.0, label: 'แถวกลางซ้าย' },
      { id: 's6-m2', role: 'target', x: 0.22, z: 0.0, label: 'แถวกลางขวา' },
      // Apex (1)
      { id: 's6-apex', role: 'target', x: 0, z: -0.34, label: 'ยอดปิรามิด' },
    ],
    repetitions: null,
    evaluationCriteria: null,
    requiresAvoidance: true,
    defaultAngle: 42,
    defaultBackspin: false,
  },
  {
    id: 7,
    code: '07',
    title: 'ฐานที่ 7: ตีลูกฐาน 3 ลูกล้อมเป้า',
    headline: 'ฝึกยิงคัดลูกเหล็ก 3 ตำแหน่งรอบลูกเป้า',
    originalImage: '/assets/aistudio/7_e44c7ba3.png',
    objectiveTitle: 'เป้าหมายการฝึกซ้อม',
    objectiveBullets: [
      'ฝึกความแม่นยำในการยิงคัดเลือกลูกเหล็ก 3 ตำแหน่งที่วางล้อมรอบลูกเป้า (แก่น)',
      'โดยควบคุมจุดตกและการปะทะไม่ให้ลูกยิงสะท้อนไปโดนลูกเป้า',
    ],
    techniqueTitle: 'เทคนิคคุมจุดตกและแนวสายตา',
    techniqueDiagram: 'spot-avoid-jack',
    techniqueBullets: [
      'ตรึงสายตามองจุดศูนย์กลางของลูกเหล็กเป้าหมายแต่ละลูก',
      'ปล่อยลูกวิถีโค้งสูงลงกดทับจุดกลางลูกเหล็กโดยตรง',
      'เพื่อถ่ายแรงส่งเฉพาะลูกเหล็กออกไปโดยไม่กระทบโดนลูกเป้า',
    ],
    procedureTitle: 'ลำดับการฝึกตี 3 ตำแหน่ง',
    procedureSteps: [
      {
        id: 's7-p1',
        title: '1. ลำดับที่ 1',
        description: 'ตีคัดลูกเหล็กที่อยู่ด้านขวาของลูกเป้า',
        activeTargetIds: ['s7-right'],
        forbiddenBallIds: ['s7-jack'],
        recommendedAngle: 38,
        recommendedPowerOffset: 0,
      },
      {
        id: 's7-p2',
        title: '2. ลำดับที่ 2',
        description: 'ตีคัดลูกเหล็กที่อยู่ด้านซ้ายของลูกเป้า',
        activeTargetIds: ['s7-left'],
        forbiddenBallIds: ['s7-jack'],
        recommendedAngle: 38,
        recommendedPowerOffset: 0,
      },
      {
        id: 's7-p3',
        title: '3. ลำดับที่ 3',
        description: 'ตีคัดลูกเหล็กที่อยู่ด้านหน้าของลูกเป้า',
        activeTargetIds: ['s7-front'],
        forbiddenBallIds: ['s7-jack'],
        recommendedAngle: 43,
        recommendedPowerOffset: -2,
        recommendedBackspin: true,
      },
    ],
    tipsTitle: 'เคล็ดลับยิงคัดไม่ให้โดนลูกเป้า',
    tipsHighlightPill: 'ปรับมุมยืนให้ตรงเป้า & ปล่อยลูกวิถีสูง',
    tipsBlocks: [
      {
        pill: 'ปรับมุมยืนให้ตรงเป้า & ปล่อยลูกวิถีสูง',
        body: 'ปรับมุมยืนและระนาบไหล่ให้ตรงกับลูกเหล็กเป้าหมายแต่ละตำแหน่ง โดยเฉพาะลูกที่ 3 ด้านหน้าลูกเป้า ควรปล่อยลูกวิถีโค้งสูงเพื่อลดการไถลไปชนลูกเป้าด้านหลัง',
      },
    ],
    supportedDistances: [10, 9, 8, 7, 6],
    defaultDistance: 10,
    targetBalls: [
      { id: 's7-jack', role: 'jack', x: 0, z: -0.02, label: 'ลูกเป้า (แก่น)' },
      { id: 's7-right', role: 'target', x: 0.32, z: 0.0, label: 'เหล็กขวา' },
      { id: 's7-left', role: 'target', x: -0.32, z: 0.0, label: 'เหล็กซ้าย' },
      { id: 's7-front', role: 'target', x: 0, z: 0.26, label: 'เหล็กหน้าเป้า' },
    ],
    repetitions: null,
    evaluationCriteria: null,
    requiresAvoidance: true,
    defaultAngle: 39,
    defaultBackspin: false,
  },
  {
    id: 8,
    code: '08',
    title: 'ฐานที่ 8: ตีลูกผสมผสาน 3 รูปแบบ',
    headline: 'ฝึกยิงข้ามฐาน คัดลูกคู่ และปิดเป้าเดี่ยว',
    originalImage: '/assets/aistudio/8_2617df2d.png',
    objectiveTitle: 'เป้าหมายการฝึกซ้อม',
    objectiveBullets: [
      'ฝึกปรับเปลี่ยนเทคนิคการยิง 3 รูปแบบต่อเนื่องในชุดเดียว',
      'ทั้งการยิงข้ามลูกอุปสรรค การยิงคัดลูกคู่ด้านข้าง และการยิงเป้าเดี่ยวอย่างแม่นยำ',
    ],
    techniqueTitle: 'เทคนิคสลับวิถีตามเป้าหมาย',
    techniqueDiagram: 'mixed-3-r-to-l',
    techniqueBullets: [
      'จุดที่ 1 เพิ่มมุมปล่อยลูกลอยโค้งสูงข้ามลูกหน้า',
      'จุดที่ 2 เล็งตรงกลางลูกขวาไม่ให้โดนลูกซ้าย',
      'และจุดที่ 3 คุมวงแกว่งตรงเป้าหมายเดี่ยว',
    ],
    procedureTitle: 'ลำดับการฝึกตี 3 จุด (ขวา → กลาง → ซ้าย)',
    procedureSteps: [
      {
        id: 's8-p1',
        title: '1. จุดที่ 1 (ฝั่งขวา)',
        description: 'ตีลูกหลังข้ามลูกเหล็กอุปสรรคด้านหน้า',
        activeTargetIds: ['s8-r-back'],
        forbiddenBallIds: ['s8-r-front'],
        recommendedAngle: 42,
        recommendedPowerOffset: 3,
      },
      {
        id: 's8-p2',
        title: '2. จุดที่ 2 (ตรงกลาง)',
        description: 'ตีคัดเฉพาะลูกขวาที่วางคู่ชิดกับลูกเหล็กอุปสรรคด้านซ้าย',
        activeTargetIds: ['s8-c-right'],
        forbiddenBallIds: ['s8-c-left'],
        recommendedAngle: 38,
        recommendedPowerOffset: 1,
      },
      {
        id: 's8-p3',
        title: '3. จุดที่ 3 (ฝั่งซ้าย)',
        description: 'ตีลูกเหล็กเป้าหมายเดี่ยวปิดท้าย',
        activeTargetIds: ['s8-l-single'],
        forbiddenBallIds: [],
        recommendedAngle: 33,
        recommendedPowerOffset: 0,
      },
    ],
    tipsTitle: 'เคล็ดลับเปลี่ยนเป้าอย่างมั่นคง',
    tipsHighlightPill: 'รีเซ็ตมุมยืน & จ้องจุดปะทะทุกครั้ง',
    tipsBlocks: [
      {
        pill: 'รีเซ็ตมุมยืน & จ้องจุดปะทะทุกครั้ง',
        body: 'ก่อนยิงแต่ละจุด ให้ปรับมุมยืนและระนาบไหล่ให้ตรงกับเป้าหมายใหม่เสมอ ตรึงสายตาที่จุดกลางลูกเป้าหมายจนกว่าลูกจะปะทะ',
      },
    ],
    supportedDistances: [10, 9, 8, 7, 6],
    defaultDistance: 10,
    targetBalls: [
      { id: 's8-l-single', role: 'target', x: -0.82, z: 0, label: 'เป้าเดี่ยวซ้าย' },
      { id: 's8-c-left', role: 'obstacle', x: -0.07, z: 0, label: 'อุปสรรคซ้ายคู่กลาง' },
      { id: 's8-c-right', role: 'target', x: 0.07, z: 0, label: 'เป้าขวาคู่กลาง' },
      { id: 's8-r-front', role: 'obstacle', x: 0.82, z: 0.24, label: 'อุปสรรคหน้าขวา' },
      { id: 's8-r-back', role: 'target', x: 0.82, z: -0.18, label: 'เป้าหลังขวา' },
    ],
    repetitions: null,
    evaluationCriteria: null,
    requiresAvoidance: true,
    defaultAngle: 38,
    defaultBackspin: false,
  },
  {
    id: 9,
    code: '09',
    title: 'ฐานที่ 9: ตีลูกผสมผสาน 3 จุด',
    headline: 'ฝึกยิงคัดลูกข้าง และตีข้ามอุปสรรค 3 จุดต่อเนื่อง',
    originalImage: '/assets/aistudio/9_5d0ce1f3.png',
    objectiveTitle: 'เป้าหมายการฝึกซ้อม',
    objectiveBullets: [
      'ฝึกปรับเปลี่ยนเทคนิคการยิง 3 รูปแบบต่อเนื่องจากซ้ายไปขวา',
      'ทั้งการยิงคัดลูกด้านข้าง และการยิงลูกโด่งข้ามลูกเหล็กและลูกเป้าโดยไม่กระทบสิ่งกีดขวาง',
    ],
    techniqueTitle: 'เทคนิคเลือกวิถีให้เหมาะกับเป้า',
    techniqueDiagram: 'mixed-3-l-to-r',
    techniqueBullets: [
      'จุดที่ 1 เล็งตรงกลางลูกซ้ายไม่ให้โดนลูกขวา',
      'จุดที่ 2 และ 3 เพิ่มมุมปล่อยลูกลอยโค้งสูง (30°–45°)',
      'ข้ามลูกเหล็กและลูกเป้าด้านหน้าลงกดทับลูกหลังโดยตรง',
    ],
    procedureTitle: 'ลำดับการฝึกตี 3 จุด (ซ้าย → กลาง → ขวา)',
    procedureSteps: [
      {
        id: 's9-p1',
        title: '1. จุดที่ 1 (ฝั่งซ้าย)',
        description: 'ตีคัดเฉพาะลูกเหล็กด้านซ้าย (O) ที่วางคู่ชิดกับลูกเหล็กอุปสรรคด้านขวา (⊗)',
        activeTargetIds: ['s9-l-target'],
        forbiddenBallIds: ['s9-l-obs'],
        recommendedAngle: 38,
        recommendedPowerOffset: 1,
      },
      {
        id: 's9-p2',
        title: '2. จุดที่ 2 (ตรงกลาง)',
        description: 'ตีลูกเหล็กด้านหลัง (O) ข้ามลูกเหล็กอุปสรรคด้านหน้า (⊗)',
        activeTargetIds: ['s9-c-back'],
        forbiddenBallIds: ['s9-c-front'],
        recommendedAngle: 41,
        recommendedPowerOffset: 3,
      },
      {
        id: 's9-p3',
        title: '3. จุดที่ 3 (ฝั่งขวา)',
        description: 'ตีลูกเหล็กด้านหลัง (O) ข้ามลูกเป้าแก่นไม้ด้านหน้า (•)',
        activeTargetIds: ['s9-r-back'],
        forbiddenBallIds: ['s9-r-jack'],
        recommendedAngle: 41,
        recommendedPowerOffset: 3,
      },
    ],
    tipsTitle: 'เคล็ดลับยิงแม่นไม่โดนอุปสรรค',
    tipsHighlightPill: 'รีเซ็ตมุมยืน & จ้องลูกเป้าหมายจนปะทะ',
    tipsBlocks: [
      {
        pill: 'รีเซ็ตมุมยืน & จ้องลูกเป้าหมายจนปะทะ',
        body: 'ปรับมุมยืนและระนาบไหล่ให้ตรงกับเป้าหมายใหม่ทุกจุด ตรึงสายตาที่จุดศูนย์กลางลูกเป้าหมายเสมอ และใช้แรงส่งจากขาลำตัวช่วยให้ลูกลอยข้ามอุปสรรคอย่างนุ่มนวล',
      },
    ],
    supportedDistances: [10, 9, 8, 7, 6],
    defaultDistance: 10,
    targetBalls: [
      { id: 's9-l-target', role: 'target', x: -0.92, z: 0, label: 'เป้าซ้าย (O)' },
      { id: 's9-l-obs', role: 'obstacle', x: -0.78, z: 0, label: 'อุปสรรคซ้าย (⊗)' },
      { id: 's9-c-front', role: 'obstacle', x: 0, z: 0.24, label: 'อุปสรรคหน้ากลาง (⊗)' },
      { id: 's9-c-back', role: 'target', x: 0, z: -0.18, label: 'เป้าหลังกลาง (O)' },
      { id: 's9-r-jack', role: 'jack-obstacle', x: 0.82, z: 0.24, label: 'แก่นหน้าขวา (•)' },
      { id: 's9-r-back', role: 'target', x: 0.82, z: -0.18, label: 'เป้าหลังขวา (O)' },
    ],
    repetitions: null,
    evaluationCriteria: null,
    requiresAvoidance: true,
    defaultAngle: 40,
    defaultBackspin: false,
  },
  {
    id: 10,
    code: '10',
    title: 'ฐานที่ 10: ฝึกตีตัดเหลี่ยม (ไม่ให้โดนลูกเป้า)',
    headline: 'ฝึกตีตัดเหลี่ยม คุมจุดชน ไม่ให้เหล็กไปโดนลูกเป้า',
    originalImage: '/assets/aistudio/10_e3826c90.png',
    objectiveTitle: 'เป้าหมายการฝึกซ้อม',
    objectiveBullets: [
      'ฝึกยิงตัดเหลี่ยมเฉพาะลูกเหล็กด้านหน้าทั้ง 3 จุด',
      'โดยควบคุมมุมเข้าปะทะและทิศทางลูกไม่ให้ลูกเหล็กหรือลูกยิงกระเด็นไปโดนลูกเป้าด้านหลัง',
    ],
    techniqueTitle: 'เทคนิคตีตัดเหลี่ยม & คุมแรงหมุน',
    techniqueDiagram: 'cut-angle-backspin',
    techniqueBullets: [
      'เล็งจุดปะทะเยื้องด้านข้างของลูกเหล็กเพื่อเบี่ยงทิศทางออกข้าง',
      'หรือใช้แรงหมุนย้อนกลับ (Backspin) ช่วยเบรกลูกไม่ให้ไหลตามไปชนลูกเป้าด้านหลัง',
    ],
    procedureTitle: 'ลำดับการฝึกตี (ขวา → กลาง → ซ้าย)',
    procedureSteps: [
      {
        id: 's10-p1',
        title: '1. จุดที่ 1 (ฝั่งขวา)',
        description: 'ตีตัดเหลี่ยมลูกเหล็กด้านขวา (O) ไม่ให้กระเด็นโดนลูกเป้าด้านหลัง (•)',
        activeTargetIds: ['s10-r-front'],
        forbiddenBallIds: ['s10-r-jack'],
        recommendedAngle: 36,
        recommendedPowerOffset: -2,
        recommendedBackspin: true,
      },
      {
        id: 's10-p2',
        title: '2. จุดที่ 2 (ตรงกลาง)',
        description: 'ตีตัดเหลี่ยมลูกเหล็กตรงกลาง (O) ไม่ให้กระเด็นโดนลูกเป้าด้านหลัง (•)',
        activeTargetIds: ['s10-c-front'],
        forbiddenBallIds: ['s10-c-jack'],
        recommendedAngle: 36,
        recommendedPowerOffset: -2,
        recommendedBackspin: true,
      },
      {
        id: 's10-p3',
        title: '3. จุดที่ 3 (ฝั่งซ้าย)',
        description: 'ตีตัดเหลี่ยมลูกเหล็กด้านซ้าย (O) ไม่ให้กระเด็นโดนลูกเป้าด้านหลัง (•)',
        activeTargetIds: ['s10-l-front'],
        forbiddenBallIds: ['s10-l-jack'],
        recommendedAngle: 36,
        recommendedPowerOffset: -2,
        recommendedBackspin: true,
      },
    ],
    tipsTitle: 'เคล็ดลับคุมเหลี่ยมไม่ให้โดนแก่น',
    tipsHighlightPill: 'เล็งเหลี่ยมข้าง & สะกิดปลายนิ้ว',
    tipsBlocks: [
      {
        pill: 'เล็งเหลี่ยมข้าง & สะกิดปลายนิ้ว',
        body: 'ปรับมุมยืนให้ตรงกับเหลี่ยมที่จะตัด ตรึงสายตาที่ขอบด้านข้างของลูกเหล็กจนกว่าลูกจะปะทะ และคลายนิ้วปล่อยด้วยนิ้วชี้เป็นนิ้วสุดท้ายเพื่อช่วยเบรกลูกไม่ให้พุ่งตรงไปโดนลูกเป้า',
      },
    ],
    supportedDistances: [10, 9, 8, 7, 6],
    defaultDistance: 10,
    targetBalls: [
      { id: 's10-l-front', role: 'target', x: -0.78, z: 0.14, label: 'เหล็กหน้าซ้าย (O)' },
      { id: 's10-l-jack', role: 'jack', x: -0.78, z: -0.22, label: 'แก่นหลังซ้าย (•)' },
      { id: 's10-c-front', role: 'target', x: 0, z: 0.14, label: 'เหล็กหน้ากลาง (O)' },
      { id: 's10-c-jack', role: 'jack', x: 0, z: -0.22, label: 'แก่นหลังกลาง (•)' },
      { id: 's10-r-front', role: 'target', x: 0.78, z: 0.14, label: 'เหล็กหน้าขวา (O)' },
      { id: 's10-r-jack', role: 'jack', x: 0.78, z: -0.22, label: 'แก่นหลังขวา (•)' },
    ],
    repetitions: null,
    evaluationCriteria: null,
    requiresAvoidance: true,
    defaultAngle: 36,
    defaultBackspin: true,
  },
];
