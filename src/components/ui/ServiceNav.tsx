import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, ClipboardList } from 'lucide-react';
import { useAdmin } from '../../store/AdminStore';
import { dayKey } from '../../utils/date';

export function ServiceNav() {
  const { state } = useAdmin();
  const location = useLocation();
  const onAppointments = location.pathname.startsWith('/appointments');
  const activeOrders = state.orders.filter((order) => order.status !== 'completed' && order.status !== 'cancelled').length;
  const todayAppointments = state.appointments.filter(
    (item) => item.date === dayKey(new Date()) && item.status !== 'cancelled',
  ).length;

  return (
    <nav className="subnav" aria-label="服务视图切换">
      <Link to="/orders" className={`subnav__tab ${!onAppointments ? 'is-active' : ''}`} aria-current={!onAppointments ? 'page' : undefined}>
        <ClipboardList size={16} strokeWidth={2} aria-hidden="true" />
        工单看板
        <span className="subnav__count num">{activeOrders}</span>
      </Link>
      <Link
        to="/appointments"
        className={`subnav__tab ${onAppointments ? 'is-active' : ''}`}
        aria-current={onAppointments ? 'page' : undefined}
      >
        <CalendarDays size={16} strokeWidth={2} aria-hidden="true" />
        预约日程
        <span className="subnav__count num">{todayAppointments}</span>
      </Link>
    </nav>
  );
}
