import type { ContentBlock } from './posts';

export interface SiteContent {
  hero_intro: string;
  footer_bio: string;
  footer_signoff: string;
  contact_email: string;
  social_facebook: string;
  social_instagram: string;
  social_youtube: string;
  social_rss: string;
  about_title: string;
  about_subtitle: string;
  about_favorites: string;
  about_blocks: ContentBlock[];
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  hero_intro:
    'Giữa một đại dương board game bao la, đây là căn phòng nhỏ để mình lưu giữ lại những ván chơi trong ký ức.',
  footer_bio:
    'Chào bạn, mình là Đại Dương. Blog này là nơi mình ghi lại cảm nhận thật sau mỗi ván chơi — không quảng cáo, không bán hàng, chỉ có xúc xắc, ảnh chụp và rất nhiều chuyện kể bên bàn.',
  footer_signoff: '— Hẹn gặp bạn ở ván tiếp theo ▸',
  contact_email: 'hello@daiduong.blog',
  social_facebook: '',
  social_instagram: '',
  social_youtube: '',
  social_rss: '',
  about_title: 'Về Đại Dương — Người giữ nhật ký bên bàn cờ',
  about_subtitle: 'Chút chuyện về mình, tủ game nhỏ và lý do căn phòng này ra đời.',
  about_favorites: 'Wingspan · Spirit Island · Brass: Birmingham · Cascadia',
  about_blocks: [
    {
      id: 'ab-1',
      type: 'heading',
      text: 'Từ một hộp game đầu tiên đến căn phòng nhỏ này',
    },
    {
      id: 'ab-2',
      type: 'paragraph',
      text: 'Mình bắt đầu chơi boardgame từ những buổi tối cuối tuần tụ tập cùng vài người bạn thân. Ban đầu chỉ là những ván bài nhẹ nhàng, rồi dần dần bị cuốn vào thế giới của những tấm bản đồ, những quân gỗ và hàng trăm cơ chế thông minh đến bất ngờ.',
    },
    {
      id: 'ab-3',
      type: 'paragraph',
      text: 'Đại Dương Boardgame ra đời không phải để bán hàng hay chạy theo điểm số, mà chỉ đơn giản là một cuốn nhật ký lưu lại cảm xúc thật sau mỗi ván chơi — kèm những bức ảnh mình tự chụp bên bàn.',
    },
  ],
};
