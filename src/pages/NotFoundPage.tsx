import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="page page--not-found">
      <div className="not-found card card--pad">
        <span className="not-found__code num">404</span>
        <div className="not-found__icon" aria-hidden="true">
          <Compass size={26} strokeWidth={1.8} />
        </div>
        <span className="eyebrow mono">ROUTE NOT FOUND · 页面未找到</span>
        <h1>这条路线暂时不在导航里</h1>
        <p>请检查地址是否正确，或回到工作台继续处理今日经营与会员服务。</p>
        <div className="not-found__actions">
          <Link to="/" className="btn btn--primary">
            返回工作台
          </Link>
          <Link to="/members" className="btn btn--ghost">
            会员档案
          </Link>
        </div>
      </div>
    </div>
  );
}
