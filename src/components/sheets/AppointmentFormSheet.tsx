import { useEffect, useState, type FormEvent } from 'react';
import { App } from 'antd';
import { AlertCircle, CalendarPlus } from 'lucide-react';
import { BRANDS, PACKAGE_CATEGORIES } from '../../config/domainMeta';
import { useAdmin } from '../../store/AdminStore';
import type { AppointmentInput, ServicePackage } from '../../types/domain';
import { dayKeyOffset } from '../../utils/date';
import { validatePhone } from '../../utils/validation';
import { FormField, SelectWrap } from '../ui/FormField';
import { Sheet } from '../ui/Sheet';

interface AppointmentFormSheetProps {
  open: boolean;
  onClose: () => void;
  defaultDate?: string;
  onCreated?: (appointmentId: string, date: string) => void;
}

interface AppointmentErrors {
  [key: string]: string | undefined;
}

function shortStaffRole(role: string): string {
  switch (role) {
    case 'manager':
      return '店长';
    case 'tesla_tech':
      return '特斯拉技师';
    case 'german_tech':
      return '德系技师';
    case 'advisor':
      return '服务顾问';
    case 'detailer':
      return '美容技师';
    default:
      return '技师';
  }
}

function techForPackage(pkg: ServicePackage | undefined): string {
  if (!pkg) return '李维';
  if (pkg.category === 'detailing') return '周航';
  if (pkg.category === 'membership') return '王琳';
  if (pkg.category === 'maintenance') return '张磊';
  return '李维';
}

export function AppointmentFormSheet({ open, onClose, defaultDate, onCreated }: AppointmentFormSheetProps) {
  const { state, createAppointment } = useAdmin();
  const { message } = App.useApp();
  const today = dayKeyOffset(new Date(), 0);
  const tomorrow = dayKeyOffset(new Date(), 1);

  const [memberId, setMemberId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [packageId, setPackageId] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [date, setDate] = useState(defaultDate ?? tomorrow);
  const [time, setTime] = useState('11:00');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [technicianName, setTechnicianName] = useState('李维');
  const [source, setSource] = useState<AppointmentInput['source']>('phone');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<AppointmentErrors>({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!open) return;
    setMemberId('');
    setCustomerName('');
    setPhone('');
    setVehicleId('');
    setPackageId('');
    setServiceName('');
    setDate(defaultDate && defaultDate >= today ? defaultDate : tomorrow);
    setTime('11:00');
    setDurationMinutes('60');
    setTechnicianName('李维');
    setSource('phone');
    setNotes('');
    setErrors({});
    setFormError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultDate]);

  const activePackages = state.packages.filter((pkg) => pkg.active);
  const memberVehicles = state.vehicles.filter((vehicle) => vehicle.memberId === memberId);
  const selectedVehicle = state.vehicles.find((vehicle) => vehicle.id === vehicleId);
  const selectedPackage = state.packages.find((pkg) => pkg.id === packageId);
  const vehicleLabel = selectedVehicle
    ? `${BRANDS[selectedVehicle.brand].label} ${selectedVehicle.model} · ${selectedVehicle.plate}`
    : '';

  const clearError = (key: string) => {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    setFormError('');
  };

  const handleMemberChange = (nextMemberId: string) => {
    setMemberId(nextMemberId);
    clearError('customerName');
    clearError('phone');
    const member = state.members.find((item) => item.id === nextMemberId);
    if (member) {
      setCustomerName(member.name);
      setPhone(member.phone);
      const firstVehicle = state.vehicles.find((item) => item.memberId === member.id);
      setVehicleId(firstVehicle?.id ?? '');
    } else {
      setCustomerName('');
      setPhone('');
      setVehicleId('');
    }
  };

  const handlePackageChange = (nextPackageId: string) => {
    setPackageId(nextPackageId);
    const pkg = state.packages.find((item) => item.id === nextPackageId);
    if (pkg) {
      setServiceName(pkg.name);
      setTechnicianName(techForPackage(pkg));
      setDurationMinutes(pkg.category === 'detailing' ? '120' : pkg.category === 'tesla_care' ? '90' : '60');
    }
    clearError('serviceName');
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: AppointmentErrors = {};
    if (!customerName.trim()) nextErrors.customerName = '请输入预约人姓名';
    const phoneError = validatePhone(phone);
    if (phoneError) nextErrors.phone = phoneError;
    if (!serviceName.trim()) nextErrors.serviceName = '请选择套餐或填写服务项目';
    if (!date) nextErrors.date = '请选择预约日期';
    else if (date < today) nextErrors.date = '预约日期不能早于今天';
    if (!time) nextErrors.time = '请选择预约时间';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError('请先修正表单中标红的错误项');
      return;
    }

    const result = createAppointment({
      memberId: memberId || undefined,
      customerName: customerName.trim(),
      phone,
      vehicleId: vehicleId || undefined,
      vehicleLabel: vehicleLabel || '到店后登记车辆',
      packageId: packageId || undefined,
      serviceName: serviceName.trim(),
      date,
      time,
      durationMinutes: Number(durationMinutes),
      technicianName,
      notes,
      source,
    });
    if (!result.ok) {
      const errorText = result.error ?? '创建预约失败';
      setFormError(errorText);
      if (errorText.includes('手机号')) nextErrors.phone = errorText;
      if (errorText.includes('预约人')) nextErrors.customerName = errorText;
      setErrors(nextErrors);
      return;
    }
    message.success(`预约已创建 · ${customerName.trim()} · ${date} ${time}`);
    onCreated?.(result.id ?? '', date);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="新增预约"
      kicker="NEW APPOINTMENT · 预约登记"
      subtitle="登记到店时间、服务项目与接待技师；会员可自动带出车辆信息，散客可直接手动填写。"
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            取消
          </button>
          <button type="submit" form="appointment-form" className="btn btn--primary">
            <CalendarPlus size={16} strokeWidth={2.2} aria-hidden="true" /> 确认预约
          </button>
        </>
      }
    >
      <form id="appointment-form" className="sheet-form" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <div className="form-error-banner" role="alert">
            <AlertCircle size={17} strokeWidth={2} aria-hidden="true" /> <span>{formError}</span>
          </div>
        ) : null}

        <section className="form-section form-section--first" aria-labelledby="appt-contact-title">
          <div className="form-section__head">
            <span className="eyebrow mono">01 · CONTACT</span>
            <h3 id="appt-contact-title">预约人信息</h3>
          </div>
          <div className="form-grid form-grid--2">
            <FormField label="关联会员" htmlFor="appt-member" hint="选择会员可自动带出姓名、手机号与车辆" full>
              <SelectWrap>
                <select
                  id="appt-member"
                  className="input select"
                  value={memberId}
                  onChange={(event) => handleMemberChange(event.target.value)}
                >
                  <option value="">散客 / 未建档车主（手动填写）</option>
                  {state.members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} · {member.phone} · 余额 {member.balance.toLocaleString('zh-CN')}
                    </option>
                  ))}
                </select>
              </SelectWrap>
            </FormField>
            <FormField label="预约人姓名" htmlFor="appt-name" required error={errors.customerName}>
              <input
                id="appt-name"
                className="input"
                value={customerName}
                onChange={(event) => {
                  setCustomerName(event.target.value);
                  clearError('customerName');
                }}
                placeholder="请输入姓名"
                aria-invalid={Boolean(errors.customerName)}
                autoFocus
              />
            </FormField>
            <FormField label="手机号" htmlFor="appt-phone" required error={errors.phone}>
              <input
                id="appt-phone"
                className="input"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  clearError('phone');
                }}
                placeholder="11 位手机号"
                aria-invalid={Boolean(errors.phone)}
              />
            </FormField>
            <FormField
              label="预约车辆"
              htmlFor="appt-vehicle"
              full
              hint={memberId && memberVehicles.length === 0 ? '该会员暂无车辆，到店后登记' : '选择后自动生成车辆标签'}
            >
              <SelectWrap>
                <select
                  id="appt-vehicle"
                  className="input select"
                  value={vehicleId}
                  onChange={(event) => setVehicleId(event.target.value)}
                  disabled={!memberId || memberVehicles.length === 0}
                >
                  <option value="">到店后登记车辆</option>
                  {memberVehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {BRANDS[vehicle.brand].label} {vehicle.model} · {vehicle.plate}
                    </option>
                  ))}
                </select>
              </SelectWrap>
            </FormField>
          </div>
        </section>

        <section className="form-section" aria-labelledby="appt-service-title">
          <div className="form-section__head">
            <span className="eyebrow mono">02 · SERVICE</span>
            <h3 id="appt-service-title">服务项目</h3>
          </div>
          <div className="form-grid form-grid--2">
            <FormField label="选择套餐" htmlFor="appt-package" full hint="可不指定套餐，直接填写服务项目">
              <SelectWrap>
                <select
                  id="appt-package"
                  className="input select"
                  value={packageId}
                  onChange={(event) => handlePackageChange(event.target.value)}
                >
                  <option value="">不指定套餐 / 自定义项目</option>
                  {activePackages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {PACKAGE_CATEGORIES[pkg.category].shortLabel} · {pkg.name} · ¥{pkg.price.toLocaleString('zh-CN')}
                    </option>
                  ))}
                </select>
              </SelectWrap>
            </FormField>
            <FormField
              label="服务项目"
              htmlFor="appt-service"
              required
              error={errors.serviceName}
              full
              hint={selectedPackage ? `已按套餐自动填写，可继续补充说明` : '如：空调异味检查、底盘异响排查'}
            >
              <input
                id="appt-service"
                className="input"
                value={serviceName}
                onChange={(event) => {
                  setServiceName(event.target.value);
                  clearError('serviceName');
                }}
                placeholder="请选择套餐或填写服务项目"
                aria-invalid={Boolean(errors.serviceName)}
              />
            </FormField>
          </div>
        </section>

        <section className="form-section" aria-labelledby="appt-time-title">
          <div className="form-section__head">
            <span className="eyebrow mono">03 · SCHEDULE</span>
            <h3 id="appt-time-title">到店时间与接待</h3>
          </div>
          <div className="form-grid form-grid--2">
            <FormField label="预约日期" htmlFor="appt-date" required error={errors.date}>
              <input
                id="appt-date"
                className="input"
                type="date"
                min={today}
                value={date}
                onChange={(event) => {
                  setDate(event.target.value);
                  clearError('date');
                }}
                aria-invalid={Boolean(errors.date)}
              />
            </FormField>
            <FormField label="到店时间" htmlFor="appt-time" required error={errors.time}>
              <input
                id="appt-time"
                className="input"
                type="time"
                step={900}
                value={time}
                onChange={(event) => {
                  setTime(event.target.value);
                  clearError('time');
                }}
                aria-invalid={Boolean(errors.time)}
              />
            </FormField>
            <FormField label="预计时长" htmlFor="appt-duration">
              <SelectWrap>
                <select
                  id="appt-duration"
                  className="input select"
                  value={durationMinutes}
                  onChange={(event) => setDurationMinutes(event.target.value)}
                >
                  <option value="30">30 分钟</option>
                  <option value="60">60 分钟</option>
                  <option value="90">90 分钟</option>
                  <option value="120">120 分钟</option>
                  <option value="180">180 分钟</option>
                </select>
              </SelectWrap>
            </FormField>
            <FormField label="接待 / 施工技师" htmlFor="appt-tech">
              <SelectWrap>
                <select
                  id="appt-tech"
                  className="input select"
                  value={technicianName}
                  onChange={(event) => setTechnicianName(event.target.value)}
                >
                  {state.staff.map((member) => (
                    <option key={member.id} value={member.name}>
                      {member.name} · {shortStaffRole(member.role)}
                    </option>
                  ))}
                </select>
              </SelectWrap>
            </FormField>
            <FormField label="预约来源" htmlFor="appt-source">
              <SelectWrap>
                <select
                  id="appt-source"
                  className="input select"
                  value={source}
                  onChange={(event) => setSource(event.target.value as AppointmentInput['source'])}
                >
                  <option value="phone">电话预约</option>
                  <option value="app">小程序 / 线上预约</option>
                  <option value="walkin">到店预约</option>
                </select>
              </SelectWrap>
            </FormField>
            <FormField label="预约备注" htmlFor="appt-notes" hint="选填，如车主关注点、期望交车时间" full>
              <textarea
                id="appt-notes"
                className="input textarea"
                rows={2}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="例如：希望上午到店，当天交车"
              />
            </FormField>
          </div>
        </section>
      </form>
    </Sheet>
  );
}
