import { useMemo, useState } from 'react';
import { App } from 'antd';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Clock,
  Phone,
  Plus,
  UserRound,
  X,
} from 'lucide-react';
import { AppointmentFormSheet } from '../components/sheets/AppointmentFormSheet';
import { CreateOrderSheet, type CreateOrderPrefill } from '../components/sheets/CreateOrderSheet';
import { StatusChip } from '../components/ui/Badges';
import { EmptyState } from '../components/ui/EmptyState';
import { ServiceNav } from '../components/ui/ServiceNav';
import { useAdmin } from '../store/AdminStore';
import { getAppointmentsForDate, getMemberById } from '../store/selectors';
import type { Appointment } from '../types/domain';
import {
  dayKeyOffset,
  formatDateKeyShort,
  formatRelativeDay,
  weekdayFromDayKey,
} from '../utils/date';
import { formatPhone } from '../utils/format';

export function AppointmentsPage() {
  const { state, setAppointmentStatus } = useAdmin();
  const { message, modal } = App.useApp();
  const now = new Date();
  const today = dayKeyOffset(now, 0);
  const tomorrow = dayKeyOffset(now, 1);

  const [selectedDate, setSelectedDate] = useState(today);
  const [formOpen, setFormOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [orderPrefill, setOrderPrefill] = useState<CreateOrderPrefill | undefined>(undefined);

  const dates = useMemo(() => {
    const list: string[] = [];
    for (let offset = 0; offset < 7; offset += 1) {
      list.push(dayKeyOffset(now, offset));
    }
    return list;
  }, [today]);

  const selectedAppointments = useMemo(
    () => getAppointmentsForDate(state, selectedDate),
    [state, selectedDate],
  );
  const todayAppointments = getAppointmentsForDate(state, today);
  const tomorrowAppointments = getAppointmentsForDate(state, tomorrow);
  const bookedCount = selectedAppointments.filter((item) => item.status === 'booked').length;
  const arrivedCount = selectedAppointments.filter((item) => item.status === 'arrived').length;
  const completedCount = selectedAppointments.filter((item) => item.status === 'completed').length;

  const handleCheckIn = (appointment: Appointment) => {
    const result = setAppointmentStatus(appointment.id, 'arrived');
    if (!result.ok) {
      message.error(result.error ?? '签到失败');
      return;
    }
    message.success(`${appointment.customerName} 已到店签到，可继续开单或完成接待`);
  };

  const handleComplete = (appointment: Appointment) => {
    const result = setAppointmentStatus(appointment.id, 'completed');
    if (!result.ok) {
      message.error(result.error ?? '操作失败');
      return;
    }
    message.success(`${appointment.customerName} 的接待已完成`);
  };

  const handleCancel = (appointment: Appointment) => {
    modal.confirm({
      title: `取消 ${appointment.customerName} 的预约？`,
      content: `预约时间：${formatRelativeDay(appointment.date, now)} ${appointment.time}，项目：${appointment.serviceName}。取消后可在当天的已取消记录中查看，但不会显示在日程里。`,
      okText: '确认取消预约',
      cancelText: '保留预约',
      okButtonProps: { danger: true },
      onOk: () => {
        const result = setAppointmentStatus(appointment.id, 'cancelled');
        if (!result.ok) {
          message.error(result.error ?? '取消失败');
          return;
        }
        message.success('预约已取消');
      },
    });
  };

  const openOrderFor = (appointment: Appointment) => {
    setOrderPrefill({
      memberId: appointment.memberId,
      vehicleId: appointment.vehicleId,
      packageId: appointment.packageId,
      notes: appointment.notes,
      appointmentId: appointment.id,
    });
    setOrderOpen(true);
  };

  return (
    <div className="page page--appointments">
      <header className="page-head">
        <div className="page-head__main">
          <span className="eyebrow mono">APPOINTMENTS · 到店日程</span>
          <h1 className="page-title">预约日程</h1>
          <p className="page-sub">
            今日 {todayAppointments.length} 位预约 · {todayAppointments.filter((item) => item.status === 'booked').length} 位待到店 · 明日 {tomorrowAppointments.length} 位
          </p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--primary" onClick={() => setFormOpen(true)}>
            <Plus size={17} strokeWidth={2.4} aria-hidden="true" /> 新增预约
          </button>
        </div>
      </header>

      <ServiceNav />

      <section className="date-strip" aria-label="选择预约日期">
        {dates.map((key) => {
          const count = getAppointmentsForDate(state, key).length;
          const isSelected = key === selectedDate;
          const label = key === today ? '今天' : key === tomorrow ? '明天' : weekdayFromDayKey(key);
          return (
            <button
              key={key}
              type="button"
              className={`date-chip ${isSelected ? 'is-active' : ''}`}
              aria-pressed={isSelected}
              onClick={() => setSelectedDate(key)}
            >
              <span className="date-chip__week">{label}</span>
              <strong className="date-chip__day num">{formatDateKeyShort(key).replace('月', '/').replace('日', '')}</strong>
              <span className="date-chip__count">
                {count > 0 ? `${count} 位` : '空闲'}
              </span>
            </button>
          );
        })}
      </section>

      <div className="appointments-summary">
        <div className="appointments-summary__title">
          <h2>
            {formatRelativeDay(selectedDate, now)}日程
            <span className="mono">{weekdayFromDayKey(selectedDate)}</span>
          </h2>
          <span className="appointments-summary__counts">
            共 <strong className="num">{selectedAppointments.length}</strong> 位 · 待到店{' '}
            <strong className="num">{bookedCount}</strong> · 已到店{' '}
            <strong className="num">{arrivedCount}</strong> · 已接待{' '}
            <strong className="num">{completedCount}</strong>
          </span>
        </div>
        {selectedAppointments.length === 0 ? (
          <div className="card card--pad">
            <EmptyState
              icon={CalendarDays}
              title={`${formatRelativeDay(selectedDate, now)}暂无预约`}
              description="车主到店前可先登记预约，方便安排工位与技师；也可以直接为到店车主开单。"
              action={
                <button type="button" className="btn btn--primary" onClick={() => setFormOpen(true)}>
                  <CalendarPlus size={16} strokeWidth={2.2} aria-hidden="true" /> 登记 {formatRelativeDay(selectedDate, now)} 预约
                </button>
              }
            />
          </div>
        ) : (
          <div className="appointment-list">
            {selectedAppointments.map((appointment) => {
              const member = getMemberById(state, appointment.memberId);
              const tone = appointment.status === 'booked' ? 'amber' : appointment.status === 'arrived' ? 'volt' : 'green';
              const statusLabel = appointment.status === 'booked' ? '待到店' : appointment.status === 'arrived' ? '已到店' : '已接待';
              return (
                <article
                  key={appointment.id}
                  className={`appointment-card appointment-card--${appointment.status}`}
                  data-testid="appointment-card"
                  data-appointment-id={appointment.id}
                >
                  <div className="appointment-card__time">
                    <strong className="num">{appointment.time}</strong>
                    <span><Clock size={13} strokeWidth={2} aria-hidden="true" /> {appointment.durationMinutes} 分钟</span>
                  </div>
                  <div className="appointment-card__body">
                    <div className="appointment-card__top">
                      <div className="appointment-card__person">
                        {member ? (
                          <Link
                            to={`/members/${member.id}`}
                            className="appointment-card__person-link"
                            aria-label={`查看 ${appointment.customerName} 的会员档案`}
                          >
                            <strong>{appointment.customerName}</strong>
                            <span className="appointment-card__member">会员档案</span>
                          </Link>
                        ) : (
                          <>
                            <strong>{appointment.customerName}</strong>
                            <span className="mini-tag">散客</span>
                          </>
                        )}
                      </div>
                      <StatusChip label={statusLabel} tone={tone} />
                    </div>
                    <div className="appointment-card__contact">
                      <a href={`tel:${appointment.phone}`} className="appointment-card__phone">
                        <Phone size={13} strokeWidth={2} aria-hidden="true" /> {formatPhone(appointment.phone)}
                      </a>
                      <span>{appointment.vehicleLabel}</span>
                    </div>
                    <div className="appointment-card__service">
                      <span className="appointment-card__service-name">{appointment.serviceName}</span>
                      <span>接待技师：{appointment.technicianName}</span>
                    </div>
                    {appointment.notes ? <p className="appointment-card__notes">{appointment.notes}</p> : null}
                    <div className="appointment-card__actions">
                      {appointment.status === 'booked' ? (
                        <>
                          <button type="button" className="btn btn--volt btn--sm" onClick={() => handleCheckIn(appointment)}>
                            <CheckCircle2 size={15} strokeWidth={2.2} aria-hidden="true" /> 到店签到
                          </button>
                          <button type="button" className="btn btn--ghost btn--sm" onClick={() => handleCancel(appointment)}>
                            <X size={15} strokeWidth={2.2} aria-hidden="true" /> 取消预约
                          </button>
                        </>
                      ) : null}
                      {appointment.status === 'arrived' ? (
                        <>
                          <button type="button" className="btn btn--primary btn--sm" onClick={() => openOrderFor(appointment)}>
                            <ClipboardList size={15} strokeWidth={2.2} aria-hidden="true" /> 开单
                          </button>
                          <button type="button" className="btn btn--ghost btn--sm" onClick={() => handleComplete(appointment)}>
                            完成接待
                          </button>
                        </>
                      ) : null}
                      {appointment.status === 'completed' && member ? (
                        <Link to={`/members/${member.id}`} className="btn btn--ghost btn--sm">
                          <UserRound size={15} strokeWidth={2.1} aria-hidden="true" /> 查看会员档案
                        </Link>
                      ) : null}
                    </div>
                  </div>
                  <span className="appointment-card__index mono" aria-hidden="true">
                    {appointment.id.replace('ap-', 'AP-')}
                  </span>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <AppointmentFormSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        defaultDate={selectedDate}
        onCreated={(_id, date) => {
          if (date) setSelectedDate(date);
        }}
      />
      <CreateOrderSheet
        open={orderOpen}
        onClose={() => {
          setOrderOpen(false);
          setOrderPrefill(undefined);
        }}
        prefill={orderPrefill}
      />
    </div>
  );
}
