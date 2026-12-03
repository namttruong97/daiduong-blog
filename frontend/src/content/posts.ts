// Sample content from the UX Pilot design "daiduong-blog - Trang chu" (v2).
// Replace with data from the API once posts are served by the backend.

export const GENRES = ['Strategy', 'Eurogame', 'Party', 'Co-op', 'Solo', '2-Player', 'Family'] as const;
export type Genre = (typeof GENRES)[number];

/** Background / text classes for each genre tag. */
export const GENRE_STYLE: Record<Genre, string> = {
  Strategy: 'bg-berry text-white',
  Eurogame: 'bg-moss text-white',
  Party: 'bg-amber text-white',
  'Co-op': 'bg-sky text-white',
  Solo: 'bg-rust text-white',
  '2-Player': 'bg-gold text-ink',
  Family: 'bg-leaf text-white',
};

export interface ContentBlock {
  id: string;
  type: 'heading' | 'paragraph' | 'image';
  text?: string;
  url?: string;
  caption?: string;
}

export interface Post {
  id?: number;
  slug: string;
  game: string;
  title: string;
  excerpt: string;
  image: string;
  imageAlt: string;
  photos: number;
  score: number;
  players: string;
  duration: string;
  /** ISO date, YYYY-MM-DD */
  date: string;
  tags: Genre[];
  readMinutes?: number;
  complexity?: string;
  playsCount?: string;
  blocks?: ContentBlock[];
  pros?: string[];
  cons?: string[];
  verdict?: string;
  featured?: boolean;
  published?: boolean;
  deletedAt?: string | null;
  daysRemaining?: number | null;
}

const IMG = 'https://storage.googleapis.com/uxpilot-auth.appspot.com';

export const FEATURED_POST: Post = {
  slug: 'wingspan',
  game: 'Wingspan',
  title: 'Wingspan: khi đàn chim chiếm trọn bàn chơi nhà mình suốt cả tháng',
  excerpt:
    'Engine-building nhẹ nhàng mà gây nghiện: mỗi lá chim là một tấm tranh màu nước, mỗi lượt là một lần “à há” khi combo bắt đầu chạy. Bài này mình kể lại 12 ván chơi 2–4 người, kèm 14 ảnh từ lúc mở hộp tới bàn chơi cuối ván.',
  image: `${IMG}/gen_8e10e5707c_15d2e3eb9e6a3b36.png`,
  imageAlt: 'Ảnh setup bàn chơi Wingspan',
  photos: 14,
  score: 9.0,
  players: '1–5 người',
  duration: '40–70p',
  date: '2025-06-18',
  tags: ['Eurogame', 'Strategy', 'Solo'],
  readMinutes: 8,
};

export const POSTS: Post[] = [
  {
    slug: 'spirit-island',
    game: 'Spirit Island',
    title: 'Spirit Island: làm thần linh bảo vệ hòn đảo, khó mà đã',
    excerpt:
      'Co-op nặng đô nhất kệ nhà mình. Mỗi lượt là một bài toán đẹp, thua cũng thấy vui vì biết mình sai ở đâu — nhưng setup thì hơi cực.',
    image: `${IMG}/gen_104b7f28f0_e5fd9a3679e3c11a.png`,
    imageAlt: 'Bàn chơi Spirit Island',
    photos: 12,
    score: 9.2,
    players: '1–4 người',
    duration: '90–120p',
    date: '2025-06-08',
    tags: ['Strategy', 'Co-op', 'Solo'],
  },
  {
    slug: 'cascadia',
    game: 'Cascadia',
    title: 'Cascadia: xếp hệ sinh thái “chill” nhất mình từng chơi',
    excerpt:
      'Ghép ô lục giác, thả gấu, cá hồi và đại bàng vào đúng môi trường. Luật 10 phút, chơi cả buổi chiều không chán, rất hợp rủ người mới.',
    image: `${IMG}/gen_1332608994_e47294efa2863799.png`,
    imageAlt: 'Bàn chơi Cascadia',
    photos: 8,
    score: 8.5,
    players: '1–4 người',
    duration: '30–45p',
    date: '2025-05-27',
    tags: ['Eurogame', 'Family', 'Solo'],
  },
  {
    slug: 'codenames',
    game: 'Codenames',
    title: 'Codenames: một từ khóa, ba tiếng cãi nhau và rất nhiều tiếng cười',
    excerpt:
      'Game party “quốc dân” cho những buổi tụ tập 6–8 người. Điểm trừ duy nhất: bản tiếng Anh làm khó hội bạn không quen từ vựng.',
    image: `${IMG}/gen_5c60211c8d_51d36d23216f4a2c.png`,
    imageAlt: 'Ván chơi Codenames',
    photos: 4,
    score: 7.5,
    players: '2–8 người',
    duration: '15p',
    date: '2025-05-14',
    tags: ['Party', 'Family'],
  },
  {
    slug: 'terraforming-mars',
    game: 'Terraforming Mars',
    title: 'Terraforming Mars: 3 tiếng biến sao Hỏa thành nhà, đáng từng phút',
    excerpt:
      'Hơn 200 lá bài, mỗi ván một chiến lược khác nhau. Component hơi “nghèo” so với giá trị gameplay, nên mình kèm ảnh nâng cấp khay nhựa.',
    image: `${IMG}/gen_225033f08e_e0958c819ac5698b.png`,
    imageAlt: 'Bàn chơi Terraforming Mars',
    photos: 10,
    score: 8.8,
    players: '1–5 người',
    duration: '120p',
    date: '2025-04-30',
    tags: ['Strategy', 'Eurogame', 'Solo'],
  },
  {
    slug: 'patchwork',
    game: 'Patchwork',
    title: 'Patchwork: khâu chăn cùng người thương, ai ngờ cũng gắt',
    excerpt:
      'Game 2 người gọn nhẹ, mang đi cà phê được. Nhìn dễ thương nhưng tính toán thời gian và nút áo thì không hề dễ chút nào.',
    image: `${IMG}/gen_1cc7d55da6_785c967e91bf2c98.png`,
    imageAlt: 'Ván chơi Patchwork',
    photos: 5,
    score: 8.0,
    players: '2 người',
    duration: '30p',
    date: '2025-04-16',
    tags: ['2-Player', 'Family'],
  },
  {
    slug: 'azul',
    game: 'Azul',
    title: 'Azul: những viên gạch đẹp đến mức không nỡ cất vào hộp',
    excerpt:
      'Cảm giác cầm gạch trên tay là lý do đủ để mua. Gameplay ăn thua ở việc “ép” đối thủ nhận gạch thừa — nhẹ nhàng mà thâm thúy.',
    image: `${IMG}/gen_c457bf2afd_e9184a5c08371ef5.png`,
    imageAlt: 'Gạch màu trong Azul',
    photos: 6,
    score: 8.2,
    players: '2–4 người',
    duration: '30–45p',
    date: '2025-04-02',
    tags: ['Eurogame', 'Family'],
  },
  {
    slug: 'pandemic',
    game: 'Pandemic',
    title: 'Pandemic: cả nhóm cùng cứu thế giới, rồi cùng thua đau đớn',
    excerpt:
      'Cánh cửa bước vào thế giới co-op. Mình chia sẻ mẹo chống “alpha player” — khi một người cứ ra lệnh cho cả bàn.',
    image: `${IMG}/gen_fbe43cb0fa_71fd9f85fa827697.png`,
    imageAlt: 'Bàn chơi Pandemic',
    photos: 7,
    score: 8.0,
    players: '2–4 người',
    duration: '45p',
    date: '2025-03-19',
    tags: ['Co-op', 'Strategy'],
  },
  {
    slug: 'jaipur',
    game: 'Jaipur',
    title: 'Jaipur: buôn lạc đà, bán gia vị — game 2 người hay nhất tầm giá',
    excerpt:
      '20 phút mỗi ván, đủ căng thẳng để chơi “thêm ván nữa” liên tục. Rất hợp làm món quà đầu tiên cho cặp đôi mới chơi boardgame.',
    image: `${IMG}/gen_1cc7d55da6_31353890eac32c7d.png`,
    imageAlt: 'Lá bài Jaipur',
    photos: 5,
    score: 8.3,
    players: '2 người',
    duration: '20–30p',
    date: '2025-03-05',
    tags: ['2-Player'],
  },
  {
    slug: 'the-crew',
    game: 'The Crew',
    title: 'The Crew: ăn bài co-op ngoài vũ trụ, im lặng mà hiểu nhau',
    excerpt:
      '50 nhiệm vụ trong một hộp bài nhỏ xíu. Không được nói chuyện về bài trên tay, nên mọi ánh mắt đều trở thành tín hiệu.',
    image: `${IMG}/gen_3f7980c3c6_085cd9d6c27c0ec9.png`,
    imageAlt: 'Lá bài The Crew',
    photos: 3,
    score: 7.8,
    players: '2–5 người',
    duration: '20p',
    date: '2025-02-20',
    tags: ['Co-op', 'Party'],
  },
];

/** "2025-06-08" -> "08.06.2025" */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

export const ALL_POSTS: Post[] = [FEATURED_POST, ...POSTS];

export function findPostBySlug(slug: string): Post | undefined {
  return ALL_POSTS.find((p) => p.slug === slug);
}

export interface ReviewSection {
  heading: string;
  paragraphs: string[];
}

export interface ReviewPhoto {
  src: string;
  caption: string;
}

export interface PostDetailData {
  complexity: string;
  playsCount: string;
  blocks: ContentBlock[];
  pros: string[];
  cons: string[];
  verdict: string;
  gallery: ReviewPhoto[];
}

interface CustomDetail {
  complexity: string;
  playsCount: string;
  sections: ReviewSection[];
  pros: string[];
  cons: string[];
  verdict: string;
}

const CUSTOM_DETAILS: Record<string, CustomDetail> = {
  wingspan: {
    complexity: '2.5 / 5 · Trung bình nhẹ',
    playsCount: '12 ván',
    sections: [
      {
        heading: 'Cảm nhận đầu tiên khi mở hộp',
        paragraphs: [
          'Wingspan là kiểu game khiến người chưa từng chơi boardgame cũng phải dừng lại nhìn. Hơn 170 lá chim với tranh màu nước vẽ tay tỉ mỉ, khay nhựa đựng trứng màu pastel và tháp đổ xúc xắc hình chuồng chim bằng bìa cứng — mọi thứ đều toát lên sự chăm chút.',
          'Điều mình thích nhất là bộ luật rất gọn: chỉ có đúng 4 hành động cơ bản (chơi chim, lấy thức ăn, đẻ trứng, rút thêm bài). Chỉ sau 10 phút giải thích, cả bàn 4 người đã có thể tự chơi mượt mà.',
        ],
      },
      {
        heading: 'Nhịp chơi & Cảm giác "đã" khi combo chạy',
        paragraphs: [
          'Vòng 1 thường khá chậm vì bạn đang gom tài nguyên và đặt những chú chim đầu tiên vào 3 môi trường: rừng, đồng cỏ và đầm lầy. Nhưng từ vòng 3 trở đi, mỗi lần kích hoạt một hàng, 3–4 năng lực chim nối đuôi nhau chạy tạo thành chuỗi combo cực kỳ thỏa mãn.',
          'Vì tương tác trực tiếp gần như không có (không cướp bài, không phá nhà nhau), không khí trên bàn luôn nhẹ nhàng, rất hợp cho buổi tối cuối tuần hoặc rủ gia đình cùng ngồi.',
        ],
      },
    ],
    pros: [
      'Hình ảnh màu nước và component trứng/xúc xắc cực kỳ bắt mắt.',
      'Luật dễ tiếp cận, người mới chỉ cần 10 phút là hiểu.',
      'Chơi solo (Automa) hoặc 2–5 người đều mượt mà.',
    ],
    cons: [
      'Ít tương tác cạnh tranh trực tiếp — ai thích "đấu đá" sẽ thấy hơi hiền.',
      'Cuối ván đếm điểm trứng nhiều khi áp đảo chiến thuật rút bài.',
    ],
    verdict:
      'Một tựa engine-building xứng đáng có mặt trên mọi kệ game gia đình: đẹp, thư giãn nhưng vẫn đủ chiều sâu để chơi lại hàng chục lần.',
  },
  'spirit-island': {
    complexity: '4.1 / 5 · Nặng đô',
    playsCount: '9 ván',
    sections: [
      {
        heading: 'Khi bạn làm thần linh bảo vệ hòn đảo',
        paragraphs: [
          'Khác hẳn với các game co-op kiểu "cùng nhau giải đố nhẹ nhàng", Spirit Island đặt người chơi vào vai những vị thần cổ đại đang hợp sức đẩy lùi quân xâm lược khỏi hòn đảo. Mỗi thần linh có bộ bài và lối chơi hoàn toàn khác biệt: có thần điều khiển sấm sét phá hủy trực diện, có thần gieo rắc nỗi sợ khiến kẻ địch tự bỏ chạy.',
          'Game giải quyết rất tốt vấn đề "alpha player" của dòng co-op: vì mỗi người có quá nhiều lựa chọn trong tay và phải phối hợp thời điểm (Fast vs Slow power), không ai đủ sức chơi thay phần người khác.',
        ],
      },
      {
        heading: 'Độ khó & Giá trị chơi lại',
        paragraphs: [
          'Những ván đầu có thể hơi choáng ngợp vì nhiều thuật ngữ (Blight, Dahan, Fear, Invader stages). Nhưng khoảnh khắc cả nhóm nhìn ra cách kết hợp 2 lá bài để quét sạch một vùng đất đang sắp bị tàn phá — cảm giác đó thật sự bùng nổ.',
        ],
      },
    ],
    pros: [
      'Chiều sâu chiến thuật đỉnh cao, mỗi vị thần là một trải nghiệm hoàn toàn mới.',
      'Chống "alpha player" rất tốt, cả bàn phải bàn bạc thực sự.',
      'Chơi solo 1–2 thần cũng cực kỳ cuốn.',
    ],
    cons: [
      'Setup và dọn bàn mất thời gian, nhiều token nhỏ.',
      'Khá kén người mới, cần ít nhất 1 người nắm vững luật để dẫn ván.',
    ],
    verdict:
      'Nếu nhóm bạn thích co-op thử thách trí tuệ và không ngại đọc chữ, Spirit Island là đỉnh cao khó có đối thủ.',
  },
};

export function getPostDetail(post: Post): PostDetailData {
  const inlineImages: ReviewPhoto[] = (post.blocks ?? [])
    .filter((b): b is ContentBlock & { url: string } => b.type === 'image' && Boolean(b.url))
    .map((b) => ({ src: b.url, caption: b.caption || post.game }));

  const gallery: ReviewPhoto[] = [];
  if (post.image) {
    gallery.push({ src: post.image, caption: post.imageAlt || `${post.game} — Ảnh bìa` });
  }
  for (const img of inlineImages) {
    if (!gallery.some((g) => g.src === img.src)) {
      gallery.push(img);
    }
  }

  if (post.blocks && post.blocks.length > 0) {
    return {
      complexity: post.complexity || (post.tags.includes('Strategy') ? '3.4 / 5 · Khá nặng' : '2.1 / 5 · Dễ tiếp cận'),
      playsCount: post.playsCount || `${Math.max(4, Math.round(post.score))} ván`,
      blocks: post.blocks,
      pros: post.pros && post.pros.length > 0 ? post.pros : [`Nhịp chơi ${post.duration} cuốn hút, dễ chơi lại nhiều lần.`],
      cons: post.cons && post.cons.length > 0 ? post.cons : ['Cần vài lượt đầu để làm quen luật nếu có người mới.'],
      verdict:
        post.verdict ||
        `${post.game} đạt ${post.score.toFixed(1)}/10 trên kệ nhà mình — một lựa chọn rất đáng thử cho ${post.players}.`,
      gallery,
    };
  }

  const custom = CUSTOM_DETAILS[post.slug];
  const fallbackBlocks: ContentBlock[] = (custom?.sections ?? [
    {
      heading: `Ấn tượng đầu tiên với ${post.game}`,
      paragraphs: [
        post.excerpt,
        `Sau khi mang ${post.game} ra bàn cùng nhóm bạn (${post.players}, thời lượng khoảng ${post.duration}), điều khiến mình nhớ nhất là nhịp độ của từng lượt đi.`,
      ],
    },
  ]).flatMap((sec, sIdx) => [
    { id: `h-${sIdx}`, type: 'heading' as const, text: sec.heading },
    ...sec.paragraphs.map((p, pIdx) => ({ id: `p-${sIdx}-${pIdx}`, type: 'paragraph' as const, text: p })),
  ]);

  return {
    complexity: post.complexity || custom?.complexity || '2.5 / 5 · Trung bình',
    playsCount: post.playsCount || custom?.playsCount || '5 ván',
    blocks: fallbackBlocks,
    pros: custom?.pros ?? [`Nhịp chơi ${post.duration} vừa vặn, dễ rủ bạn bè chơi lại.`],
    cons: custom?.cons ?? ['Cần vài lượt đầu làm quen biểu tượng nếu có người mới.'],
    verdict:
      custom?.verdict ??
      `${post.game} đạt ${post.score.toFixed(1)}/10 trên kệ nhà mình — lựa chọn rất đáng thử cho ${post.players}.`,
    gallery,
  };
}
