import type { LucideIcon } from 'lucide-react';

interface ComingSoonProps {
  icon: LucideIcon;
  title: string;
  description: string;
  color?: string;
}

export default function ComingSoon({ icon: Icon, title, description, color = 'text-cyan-400/60' }: ComingSoonProps) {
  return (
    <div className="flex-1 flex items-center justify-center p-8 fade-in">
      <div className="soon-card">
        <div className="soon-card-icon">
          <Icon size={28} className={color} />
        </div>
        <h3 className="text-[15px] font-semibold text-white/75 mb-2">{title}</h3>
        <p className="text-[12px] text-white/30 leading-relaxed mb-5 max-w-65 mx-auto">
          {description}
        </p>
        <span className="soon-badge-lg">Coming Soon</span>
      </div>
    </div>
  );
}
