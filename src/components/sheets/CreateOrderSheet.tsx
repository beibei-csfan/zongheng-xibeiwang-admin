import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { App } from 'antd';
import { AlertCircle, CheckCircle2, Wallet } from 'lucide-react';
import { BRANDS, PAYMENT_METHODS, PAYMENT_ORDER } from '../../config/domainMeta';
import { useAdmin } from '../../store/AdminStore';
import type {
  AdminState,
  PaymentMethod,
  ServicePackage,
  Staff,
  Vehicle,
} from '../../types/domain';
import { formatMoney, formatMileage } from '../../utils/format';
import { FormField, SelectWrap } from '../ui/FormField';
import { Sheet } from '../ui/Sheet';

export interface CreateOrderPrefill {
  memberId?: string;
  vehicleId?: string;
  packageId?: string;
  technicianId?: string;
  notes?: string;
  appointmentId?: string;
}

interface CreateOrderSheetProps {
  open: boolean;
  onClose: () => void;
  prefill?: CreateOrderPrefill;
  onCreated?: (result: { orderId: string; memberId: string }) => void;
}

function defaultTechnicianId(pkg: ServicePackage | undefined, staff: Staff[]): string {
  const preferredRole =
    pkg?.category === 'detailing'
      ? 'detailer'
      : pkg?.category === 'membership'
        ? 'advisor'
        : pkg?.category === 'maintenance'
          ? 'german_tech'
          : 'tesla_tech';
  const match = staff.find((member) => member.role === preferredRole);
  return match?.id ?? staff[0]?.id ?? '';
}

function shortStaffRole(role: Staff['role']): string {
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
  }
}

function pickPackage(
  packages: ServicePackage[],
  vehicle: Vehicle | undefined,
  preferredId?: string,
): ServicePackage | undefined {
  if (!vehicle) return undefined;
  const applicable = packages.filter((pkg) => pkg.active && pkg.brands.includes(vehicle.brand));
  return (
    applicable.find((pkg) => pkg.id === preferredId) ??
    applicable.find((pkg) => pkg.featured) ??
    applicable[0]
  );
}

function resolveInitial(state: AdminState, prefill?: CreateOrderPrefill) {
  const active = state.packages.filter((pkg) => pkg.active);
  const preferred = prefill?.packageId ? active.find((pkg) => pkg.id === prefill.packageId) : undefined;
  let member = state.members.find((item) => item.id === prefill?.memberId);
  let vehicle = member
    ? state.vehicles.find((item) => item.id === prefill?.vehicleId && item.memberId === member?.id) ??
      state.vehicles.find((item) => item.memberId === member?.id)
    : undefined;

  if (preferred && (!member || !vehicle || !preferred.brands.includes(vehicle.brand))) {
    for (const candidate of state.members) {
      const matched = state.vehicles.find(
        (item) => item.memberId === candidate.id && preferred.brands.includes(item.brand),
      );
      if (matched) {
        member = candidate;
        vehicle = matched;
        break;
      }
    }
  }
  if (!member) {
    member = state.members[0];
    vehicle = state.vehicles.find((item) => item.memberId === member?.id);
  }
  if (!vehicle && member) {
    vehicle = state.vehicles.find((item) => item.memberId === member.id);
  }
  const pkg = pickPackage(active, vehicle, prefill?.packageId);
  const techId =
    prefill?.technicianId && state.staff.some((item) => item.id === prefill.technicianId)
      ? prefill.technicianId
      : defaultTechnicianId(pkg, state.staff);
  return { member, vehicle, pkg, techId };
}

export function CreateOrderSheet({ open, onClose, prefill, onCreated }: CreateOrderSheetProps) {
  const { state, createOrder, setAppointmentStatus } = useAdmin();
  const { message } = App.useApp();

  const [memberId, setMemberId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [packageId, setPackageId] = useState('');
  const [technicianId, setTechnicianId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wechat');
  const [discount, setDiscount] = useState('0');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const initial = resolveInitial(state, prefill);
    setMemberId(initial.member?.id ?? '');
    setVehicleId(initial.vehicle?.id ?? '');
    setPackageId(initial.pkg?.id ?? '');
    setTechnicianId(initial.techId);
    setPaymentMethod(
      initial.member && initial.pkg && initial.member.balance >= initial.pkg.price ? 'balance' : 'wechat',
    );
    setDiscount('0');
    setNotes(prefill?.notes ?? '');
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, prefill?.memberId, prefill?.vehicleId, prefill?.packageId, prefill?.technicianId, prefill?.notes]);

  const activePackages = useMemo(() => state.packages.filter((pkg) => pkg.active), [state.packages]);
  const selectedMember = state.members.find((item) => item.id === memberId);
  const memberVehicles = useMemo(
    () => state.vehicles.filter((item) => item.memberId === memberId),
    [state.vehicles, memberId],
  );
  const selectedVehicle = state.vehicles.find((item) => item.id === vehicleId);
  const applicablePackages = useMemo(
    () =>
      selectedVehicle
        ? activePackages.filter((pkg) => pkg.brands.includes(selectedVehicle.brand))
        : activePackages,
    [activePackages, selectedVehicle],
  );
  const selectedPackage = state.packages.find((pkg) => pkg.id === packageId);
  const price = selectedPackage?.price ?? 0;
  const discountNumber = Number.isFinite(Number(discount)) ? Math.max(0, Math.round(Number(discount))) : 0;
  const amount = Math.max(0, price - discountNumber);
  const points = Math.floor(amount / 10);
  const discountError =
    discountNumber > price ? `优惠金额不能高于套餐价 ${formatMoney(price)}` : undefined;
  const balanceShortfall =
    paymentMethod === 'balance' && selectedMember ? selectedMember.balance < amount : false;

  const applyPackageDefaults = (pkg: ServicePackage | undefined) => {
    setPackageId(pkg?.id ?? '');
    if (pkg) setTechnicianId(defaultTechnicianId(pkg, state.staff));
  };

  const handleMemberChange = (nextMemberId: string) => {
    setMemberId(nextMemberId);
    setError('');
    const nextVehicle = state.vehicles.find((item) => item.memberId === nextMemberId);
    setVehicleId(nextVehicle?.id ?? '');
    const nextPkg = pickPackage(activePackages, nextVehicle, packageId);
    applyPackageDefaults(nextPkg);
  };

  const handleVehicleChange = (nextVehicleId: string) => {
    setVehicleId(nextVehicleId);
    setError('');
    const nextVehicle = state.vehicles.find((item) => item.id === nextVehicleId);
    const nextPkg = pickPackage(activePackages, nextVehicle, packageId);
    applyPackageDefaults(nextPkg);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!memberId || !vehicleId || !packageId || !technicianId) {
      setError('请完整选择会员、车辆、套餐与施工技师');
      return;
    }
    if (discountError) {
      setError(discountError);
      return;
    }
    const result = createOrder({
      memberId,
      vehicleId,
      packageId,
      technicianId,
      paymentMethod,
      discount: discountNumber,
      notes,
    });
    if (!result.ok) {
      const messageText = result.error ?? '开单失败，请检查填写内容';
      setError(messageText);
      message.error(messageText);
      return;
    }
    if (prefill?.appointmentId) {
      setAppointmentStatus(prefill.appointmentId, 'completed');
    }
    const orderId = result.id ?? '';
    message.success(`开单成功 · ${orderId} · 已收款 ${formatMoney(amount)}`);
    onCreated?.({ orderId, memberId });
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="开单 / 售卡"
      kicker="CREATE WORK ORDER · 会员开单"
      subtitle="选择会员、车辆与套餐，系统自动匹配适用品牌并校验储值余额。"
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            取消
          </button>
          <button type="submit" form="create-order-form" className="btn btn--primary">
            确认开单 · {formatMoney(amount)}
          </button>
        </>
      }
    >
      <form id="create-order-form" className="sheet-form" onSubmit={handleSubmit} noValidate>
        {error ? (
          <div className="form-error-banner" role="alert" data-testid="order-form-error">
            <AlertCircle size={17} strokeWidth={2} aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="form-grid form-grid--2">
          <FormField label="会员" htmlFor="order-member" required>
            <SelectWrap>
              <select
                id="order-member"
                className="input select"
                value={memberId}
                onChange={(event) => handleMemberChange(event.target.value)}
              >
                {state.members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} · 尾号 {member.phone.slice(-4)}
                  </option>
                ))}
              </select>
            </SelectWrap>
          </FormField>

          <FormField
            label="车辆"
            htmlFor="order-vehicle"
            required
            hint={selectedVehicle ? `${selectedVehicle.model} · ${formatMileage(selectedVehicle.mileage)}` : undefined}
          >
            <SelectWrap>
              <select
                id="order-vehicle"
                className="input select"
                value={vehicleId}
                onChange={(event) => handleVehicleChange(event.target.value)}
              >
                {memberVehicles.length === 0 ? <option value="">该会员暂无车辆</option> : null}
                {memberVehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {BRANDS[vehicle.brand].label} {vehicle.plate}
                  </option>
                ))}
              </select>
            </SelectWrap>
          </FormField>

          <FormField
            label="服务套餐"
            htmlFor="order-package"
            required
            full
            hint={selectedPackage?.subtitle}
          >
            <SelectWrap>
              <select
                id="order-package"
                className="input select"
                value={packageId}
                onChange={(event) => {
                  const next = activePackages.find((pkg) => pkg.id === event.target.value);
                  setError('');
                  applyPackageDefaults(next);
                }}
              >
                {applicablePackages.length === 0 ? <option value="">暂无适用套餐</option> : null}
                {applicablePackages.map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>
                    {pkg.name} · 会员价 {formatMoney(pkg.price)}
                  </option>
                ))}
              </select>
            </SelectWrap>
          </FormField>

          <FormField label="施工技师" htmlFor="order-technician" required>
            <SelectWrap>
              <select
                id="order-technician"
                className="input select"
                value={technicianId}
                onChange={(event) => setTechnicianId(event.target.value)}
              >
                {state.staff.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} · {shortStaffRole(member.role)}
                  </option>
                ))}
              </select>
            </SelectWrap>
          </FormField>

          <FormField
            label="优惠减免"
            htmlFor="order-discount"
            hint="从会员价中直接减免，默认 0"
            error={discountError}
          >
            <div className="input-affix">
              <span className="input-affix__prefix">¥</span>
              <input
                id="order-discount"
                className="input input--affix"
                type="number"
                inputMode="numeric"
                min={0}
                max={price}
                step={1}
                value={discount}
                onChange={(event) => {
                  setDiscount(event.target.value);
                  setError('');
                }}
                aria-invalid={Boolean(discountError)}
              />
            </div>
          </FormField>
        </div>

        <div className="form-section">
          <div className="form-section__head">
            <span className="eyebrow mono">PAYMENT · 收款</span>
            <h3>收款方式</h3>
          </div>
          <div className="choice-grid choice-grid--payment" role="radiogroup" aria-label="收款方式">
            {PAYMENT_ORDER.map((method) => {
              const selected = paymentMethod === method;
              return (
                <button
                  key={method}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`choice-card ${selected ? 'is-selected' : ''}`}
                  onClick={() => {
                    setPaymentMethod(method);
                    setError('');
                  }}
                >
                  <span className="choice-card__title">{PAYMENT_METHODS[method].label}</span>
                  <span className="choice-card__meta mono">
                    {method === 'balance' && selectedMember
                      ? `可用 ${formatMoney(selectedMember.balance)}`
                      : PAYMENT_METHODS[method].en}
                  </span>
                  {selected ? (
                    <span className="choice-card__check" aria-hidden="true">
                      <CheckCircle2 size={15} strokeWidth={2.2} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {balanceShortfall && selectedMember ? (
            <p className="field-error choice-warning" role="status">
              <Wallet size={14} aria-hidden="true" /> 会员储值余额不足，还差 {formatMoney(amount - selectedMember.balance)}；请更换支付方式或先充值。
            </p>
          ) : null}
        </div>

        <div className="form-section">
          <FormField label="施工备注" htmlFor="order-notes" hint="选填，例如车主关注点、施工要求或交车时间">
            <textarea
              id="order-notes"
              className="input textarea"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="例如：车主关注 BMS 单体压差，施工后附数据截图"
            />
          </FormField>
        </div>

        <div className="order-summary" aria-label="订单金额预览">
          <div className="order-summary__head">
            <span className="eyebrow mono">SUMMARY · 金额预览</span>
            <span className="order-summary__badge">已自动匹配会员价</span>
          </div>
          <dl className="order-summary__rows">
            <div>
              <dt>套餐会员价</dt>
              <dd className="num">{formatMoney(price)}</dd>
            </div>
            {selectedPackage ? (
              <div>
                <dt>门店原价</dt>
                <dd className="num order-summary__muted">{formatMoney(selectedPackage.originalPrice)}</dd>
              </div>
            ) : null}
            <div>
              <dt>优惠减免</dt>
              <dd className="num">-{formatMoney(discountNumber)}</dd>
            </div>
            <div className="order-summary__total">
              <dt>实收金额</dt>
              <dd className="num">{formatMoney(amount)}</dd>
            </div>
            <div>
              <dt>预计积分</dt>
              <dd className="num">+{points}</dd>
            </div>
            {paymentMethod === 'balance' && selectedMember ? (
              <div>
                <dt>支付后储值余额</dt>
                <dd className={`num ${balanceShortfall ? 'is-danger' : ''}`}>
                  {balanceShortfall
                    ? `余额不足（差 ${formatMoney(amount - selectedMember.balance)}）`
                    : formatMoney(selectedMember.balance - amount)}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      </form>
    </Sheet>
  );
}
