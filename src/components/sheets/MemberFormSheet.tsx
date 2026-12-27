import { useEffect, useState, type FormEvent } from 'react';
import { App } from 'antd';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { CSSProperties } from 'react';
import { BRAND_ORDER, BRANDS, TIER_ORDER, TIERS } from '../../config/domainMeta';
import { useAdmin } from '../../store/AdminStore';
import type { Brand, MemberTier, VehicleInput } from '../../types/domain';
import { dayKeyOffset } from '../../utils/date';
import {
  buildTirePressure,
  parseTags,
  validatePhone,
  validatePlate,
  validatePositiveNumber,
  validateVin,
} from '../../utils/validation';
import { FormField, SelectWrap } from '../ui/FormField';
import { Sheet } from '../ui/Sheet';

interface MemberFormSheetProps {
  open: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  memberId?: string;
  onCreated?: (memberId: string) => void;
}

interface FormErrors {
  [key: string]: string | undefined;
}

const DEFAULT_TESLA = {
  soh: '98',
  range: '450',
  software: '2026.44.25',
  tirePressure: '2.9 / 2.9 / 2.9 / 2.9',
  tread: '7.2',
  brake: '0.8',
};

const BRAND_LABEL: Record<Brand, string> = {
  tesla: '特斯拉',
  landrover: '路虎',
  bmw: '宝马',
  mercedes: '奔驰',
  volkswagen: '大众',
};

export function MemberFormSheet({ open, onClose, mode, memberId, onCreated }: MemberFormSheetProps) {
  const { state, addMember, updateMember } = useAdmin();
  const { message } = App.useApp();
  const editingMember = state.members.find((member) => member.id === memberId);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [tier, setTier] = useState<MemberTier>('gold');
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [brand, setBrand] = useState<Brand>('tesla');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2025');
  const [plate, setPlate] = useState('');
  const [color, setColor] = useState('');
  const [mileage, setMileage] = useState('0');
  const [vin, setVin] = useState('');
  const [nextServiceNote, setNextServiceNote] = useState('');
  const [soh, setSoh] = useState(DEFAULT_TESLA.soh);
  const [range, setRange] = useState(DEFAULT_TESLA.range);
  const [software, setSoftware] = useState(DEFAULT_TESLA.software);
  const [tirePressure, setTirePressure] = useState(DEFAULT_TESLA.tirePressure);
  const [tread, setTread] = useState(DEFAULT_TESLA.tread);
  const [brake, setBrake] = useState(DEFAULT_TESLA.brake);
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setFormError('');
    if (mode === 'edit' && editingMember) {
      setName(editingMember.name);
      setPhone(editingMember.phone);
      setTier(editingMember.tier);
      setTags(editingMember.tags.join('、'));
      setNotes(editingMember.notes);
      return;
    }
    setName('');
    setPhone('');
    setTier('gold');
    setTags('');
    setNotes('');
    setBrand('tesla');
    setModel('');
    setYear('2025');
    setPlate('');
    setColor('');
    setMileage('0');
    setVin('');
    setNextServiceNote('');
    setSoh(DEFAULT_TESLA.soh);
    setRange(DEFAULT_TESLA.range);
    setSoftware(DEFAULT_TESLA.software);
    setTirePressure(DEFAULT_TESLA.tirePressure);
    setTread(DEFAULT_TESLA.tread);
    setBrake(DEFAULT_TESLA.brake);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, memberId]);

  const clearError = (key: string) => {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    setFormError('');
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    if (!name.trim()) nextErrors.name = '请输入会员姓名';
    const phoneError = validatePhone(phone);
    if (phoneError) nextErrors.phone = phoneError;

    const tagList = parseTags(tags);

    if (mode === 'edit') {
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        setFormError('请先修正表单中标红的错误项');
        return;
      }
      if (!memberId) {
        setFormError('未找到要编辑的会员');
        return;
      }
      const result = updateMember(memberId, { name, phone, tier, tags: tagList, notes });
      if (!result.ok) {
        setFormError(result.error ?? '保存失败');
        if (result.error?.includes('手机号')) nextErrors.phone = result.error;
        setErrors(nextErrors);
        return;
      }
      message.success('会员资料已更新');
      onClose();
      return;
    }

    if (!model.trim()) nextErrors.model = '请输入车型，如 Model Y 长续航全轮驱动版';
    const yearError = validatePositiveNumber(Number(year), '年份', { min: 1990, max: 2030, integer: true });
    if (yearError) nextErrors.year = yearError;
    const plateError = validatePlate(plate);
    if (plateError) nextErrors.plate = plateError;
    const mileageError = validatePositiveNumber(Number(mileage), '里程', { min: 0, max: 1000000 });
    if (mileageError) nextErrors.mileage = mileageError;
    const vinError = validateVin(vin, false);
    if (vinError) nextErrors.vin = vinError;

    if (brand === 'tesla') {
      const sohError = validatePositiveNumber(Number(soh), '电池健康度', { min: 0, max: 100 });
      if (sohError) nextErrors.soh = sohError;
      const rangeError = validatePositiveNumber(Number(range), '满电续航', { min: 50, max: 1200 });
      if (rangeError) nextErrors.range = rangeError;
      if (!software.trim()) nextErrors.software = '请输入车机版本';
      const tireParts = tirePressure
        .split(/[/,，\s]+/)
        .filter(Boolean)
        .map((item) => Number(item));
      if (tireParts.length !== 4 || tireParts.some((item) => !Number.isFinite(item) || item < 1.5 || item > 4.0)) {
        nextErrors.tirePressure = '请填写 4 个胎压值（1.5–4.0 bar），如 2.9 / 2.9 / 2.9 / 2.9';
      }
      const treadError = validatePositiveNumber(Number(tread), '轮胎花纹', { min: 0, max: 15 });
      if (treadError) nextErrors.tread = treadError;
      const brakeError = validatePositiveNumber(Number(brake), '刹车油含水率', { min: 0, max: 10 });
      if (brakeError) nextErrors.brake = brakeError;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setFormError('请先修正表单中标红的错误项');
      return;
    }

    const vehicle: VehicleInput = {
      brand,
      model: model.trim(),
      year: Number(year),
      plate,
      vin,
      color: color.trim(),
      mileage: Number(mileage),
      nextServiceDate: dayKeyOffset(new Date(), 30),
      nextServiceNote: nextServiceNote.trim() || '常规检查',
      ...(brand === 'tesla'
        ? {
            tesla: {
              batterySoh: Number(soh),
              rangeKm: Number(range),
              softwareVersion: software.trim(),
              tirePressure: buildTirePressure(tirePressure),
              tireTreadMm: Number(tread),
              brakeFluidMoisturePct: Number(brake),
            },
          }
        : {}),
    };

    const result = addMember({
      name: name.trim(),
      phone,
      tier,
      tags: tagList,
      notes,
      vehicle,
    });
    if (!result.ok) {
      const errorText = result.error ?? '建档失败，请检查填写内容';
      setFormError(errorText);
      if (errorText.includes('手机号')) nextErrors.phone = errorText;
      if (errorText.includes('车牌')) nextErrors.plate = errorText;
      setErrors(nextErrors);
      return;
    }
    message.success(`会员建档成功 · ${name.trim()}`);
    onCreated?.(result.id ?? '');
    onClose();
  };

  const formId = `member-form-${mode}`;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={mode === 'create' ? '新增会员' : '编辑会员资料'}
      kicker={mode === 'create' ? 'NEW MEMBER · 会员建档' : 'EDIT MEMBER · 资料维护'}
      subtitle={
        mode === 'create'
          ? '一次完成会员与首台车辆建档；特斯拉车辆可同步录入三电健康基线。'
          : '更新会员基础资料、等级与标签；手机号需保持唯一。'
      }
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            取消
          </button>
          <button type="submit" form={formId} className="btn btn--primary">
            {mode === 'create' ? '保存并建档' : '保存修改'}
          </button>
        </>
      }
    >
      <form id={formId} className="sheet-form" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <div className="form-error-banner" role="alert">
            <AlertCircle size={17} strokeWidth={2} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <section className="form-section form-section--first" aria-labelledby="member-base-title">
          <div className="form-section__head">
            <span className="eyebrow mono">01 · PROFILE</span>
            <h3 id="member-base-title">会员信息</h3>
          </div>
          <div className="form-grid form-grid--2">
            <FormField label="会员姓名" htmlFor="member-name" required error={errors.name}>
              <input
                id="member-name"
                className="input"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  clearError('name');
                }}
                placeholder="请输入姓名"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'member-name-error' : undefined}
                autoFocus
              />
            </FormField>
            <FormField label="手机号" htmlFor="member-phone" required error={errors.phone} hint="用于预约提醒与会员识别">
              <input
                id="member-phone"
                className="input"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  clearError('phone');
                }}
                placeholder="11 位手机号"
                autoComplete="tel"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'member-phone-error' : 'member-phone-hint'}
              />
            </FormField>
            <FormField label="会员等级" htmlFor="member-tier" required>
              <SelectWrap>
                <select
                  id="member-tier"
                  className="input select"
                  value={tier}
                  onChange={(event) => setTier(event.target.value as MemberTier)}
                >
                  {TIER_ORDER.map((item) => (
                    <option key={item} value={item}>
                      {TIERS[item].label} · {TIERS[item].en}
                    </option>
                  ))}
                </select>
              </SelectWrap>
            </FormField>
            <FormField label="会员标签" htmlFor="member-tags" hint="用顿号或逗号分隔，最多 6 个">
              <input
                id="member-tags"
                className="input"
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="如：技术型车主、高复购"
              />
            </FormField>
            <FormField label="备注" htmlFor="member-notes" full>
              <textarea
                id="member-notes"
                className="input textarea"
                rows={2}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="沟通偏好、车辆使用场景、历史问题等"
              />
            </FormField>
          </div>
        </section>

        {mode === 'create' ? (
          <>
            <section className="form-section" aria-labelledby="member-vehicle-title">
              <div className="form-section__head">
                <span className="eyebrow mono">02 · VEHICLE</span>
                <h3 id="member-vehicle-title">首台车辆</h3>
              </div>

              <div className="form-field form-field--full">
                <span className="form-label" id="brand-pick-label">
                  车辆品牌 <span className="form-label__req" aria-hidden="true">*</span>
                </span>
                <div className="brand-pick-grid" role="radiogroup" aria-labelledby="brand-pick-label">
                  {BRAND_ORDER.map((item) => {
                    const meta = BRANDS[item];
                    const selected = brand === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`brand-pick ${selected ? 'is-selected' : ''}`}
                        style={{ '--brand-color': meta.color } as CSSProperties}
                        onClick={() => setBrand(item)}
                      >
                        <span className="brand-pick__short mono">{meta.short}</span>
                        <span className="brand-pick__label">{BRAND_LABEL[item]}</span>
                        {selected ? (
                          <span className="brand-pick__check" aria-hidden="true">
                            <CheckCircle2 size={15} strokeWidth={2.2} />
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="form-grid form-grid--2">
                <FormField
                  label="车型"
                  htmlFor="vehicle-model"
                  required
                  error={errors.model}
                  full
                >
                  <input
                    id="vehicle-model"
                    className="input"
                    value={model}
                    onChange={(event) => {
                      setModel(event.target.value);
                      clearError('model');
                    }}
                    placeholder={brand === 'tesla' ? '如 Model Y 长续航全轮驱动版' : '如 530Li 2.0T 尊享型'}
                    aria-invalid={Boolean(errors.model)}
                    aria-describedby={errors.model ? 'vehicle-model-error' : undefined}
                  />
                </FormField>
                <FormField label="车牌号" htmlFor="vehicle-plate" required error={errors.plate}>
                  <input
                    id="vehicle-plate"
                    className="input"
                    value={plate}
                    onChange={(event) => {
                      setPlate(event.target.value.toUpperCase());
                      clearError('plate');
                    }}
                    placeholder="如 京AD·58217"
                    autoCapitalize="characters"
                    aria-invalid={Boolean(errors.plate)}
                    aria-describedby={errors.plate ? 'vehicle-plate-error' : undefined}
                  />
                </FormField>
                <FormField label="年份" htmlFor="vehicle-year" required error={errors.year}>
                  <input
                    id="vehicle-year"
                    className="input"
                    type="number"
                    inputMode="numeric"
                    min={1990}
                    max={2030}
                    value={year}
                    onChange={(event) => {
                      setYear(event.target.value);
                      clearError('year');
                    }}
                    aria-invalid={Boolean(errors.year)}
                    aria-describedby={errors.year ? 'vehicle-year-error' : undefined}
                  />
                </FormField>
                <FormField label="颜色" htmlFor="vehicle-color">
                  <input
                    id="vehicle-color"
                    className="input"
                    value={color}
                    onChange={(event) => setColor(event.target.value)}
                    placeholder="如 珍珠白"
                  />
                </FormField>
                <FormField label="当前里程（km）" htmlFor="vehicle-mileage" required error={errors.mileage}>
                  <input
                    id="vehicle-mileage"
                    className="input"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={mileage}
                    onChange={(event) => {
                      setMileage(event.target.value);
                      clearError('mileage');
                    }}
                    aria-invalid={Boolean(errors.mileage)}
                    aria-describedby={errors.mileage ? 'vehicle-mileage-error' : undefined}
                  />
                </FormField>
                <FormField label="车架号 VIN" htmlFor="vehicle-vin" error={errors.vin} hint="选填，17 位，不含 I / O / Q">
                  <input
                    id="vehicle-vin"
                    className="input"
                    value={vin}
                    onChange={(event) => {
                      setVin(event.target.value.toUpperCase());
                      clearError('vin');
                    }}
                    placeholder="选填，17 位 VIN"
                    autoCapitalize="characters"
                    aria-invalid={Boolean(errors.vin)}
                    aria-describedby={errors.vin ? 'vehicle-vin-error' : 'vehicle-vin-hint'}
                  />
                </FormField>
                <FormField label="下次养护建议" htmlFor="vehicle-next-service" full>
                  <input
                    id="vehicle-next-service"
                    className="input"
                    value={nextServiceNote}
                    onChange={(event) => setNextServiceNote(event.target.value)}
                    placeholder="如 首年三电体检 / 机油机滤更换"
                  />
                </FormField>
              </div>
            </section>

            {brand === 'tesla' ? (
              <section className="form-section" aria-labelledby="member-tesla-title">
                <div className="form-section__head">
                  <span className="eyebrow mono">03 · TESLA HEALTH</span>
                  <h3 id="member-tesla-title">特斯拉专项档案</h3>
                  <span className="form-section__hint">录入三电基线，后续自动生成健康预警</span>
                </div>
                <div className="form-grid form-grid--2">
                  <FormField label="电池健康度 SOH（%）" htmlFor="tesla-soh" required error={errors.soh}>
                    <input
                      id="tesla-soh"
                      className="input"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={100}
                      step={0.1}
                      value={soh}
                      onChange={(event) => {
                        setSoh(event.target.value);
                        clearError('soh');
                      }}
                      aria-invalid={Boolean(errors.soh)}
                      aria-describedby={errors.soh ? 'tesla-soh-error' : undefined}
                    />
                  </FormField>
                  <FormField label="表显满电续航（km）" htmlFor="tesla-range" required error={errors.range}>
                    <input
                      id="tesla-range"
                      className="input"
                      type="number"
                      inputMode="numeric"
                      value={range}
                      onChange={(event) => {
                        setRange(event.target.value);
                        clearError('range');
                      }}
                      aria-invalid={Boolean(errors.range)}
                      aria-describedby={errors.range ? 'tesla-range-error' : undefined}
                    />
                  </FormField>
                  <FormField label="车机版本" htmlFor="tesla-software" required error={errors.software}>
                    <input
                      id="tesla-software"
                      className="input num"
                      value={software}
                      onChange={(event) => {
                        setSoftware(event.target.value);
                        clearError('software');
                      }}
                      placeholder="如 2026.44.25"
                      aria-invalid={Boolean(errors.software)}
                      aria-describedby={errors.software ? 'tesla-software-error' : undefined}
                    />
                  </FormField>
                  <FormField
                    label="四轮胎压（bar）"
                    htmlFor="tesla-tires"
                    required
                    error={errors.tirePressure}
                    hint="左前 / 右前 / 左后 / 右后，冷胎建议 2.9"
                  >
                    <input
                      id="tesla-tires"
                      className="input num"
                      value={tirePressure}
                      onChange={(event) => {
                        setTirePressure(event.target.value);
                        clearError('tirePressure');
                      }}
                      placeholder="2.9 / 2.9 / 2.9 / 2.9"
                      aria-invalid={Boolean(errors.tirePressure)}
                      aria-describedby={errors.tirePressure ? 'tesla-tires-error' : 'tesla-tires-hint'}
                    />
                  </FormField>
                  <FormField label="轮胎花纹（mm）" htmlFor="tesla-tread" required error={errors.tread}>
                    <input
                      id="tesla-tread"
                      className="input"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={15}
                      step={0.1}
                      value={tread}
                      onChange={(event) => {
                        setTread(event.target.value);
                        clearError('tread');
                      }}
                      aria-invalid={Boolean(errors.tread)}
                      aria-describedby={errors.tread ? 'tesla-tread-error' : undefined}
                    />
                  </FormField>
                  <FormField label="刹车油含水率（%）" htmlFor="tesla-brake" required error={errors.brake} hint="超过 3% 建议更换 DOT4 制动液">
                    <input
                      id="tesla-brake"
                      className="input"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={10}
                      step={0.1}
                      value={brake}
                      onChange={(event) => {
                        setBrake(event.target.value);
                        clearError('brake');
                      }}
                      aria-invalid={Boolean(errors.brake)}
                      aria-describedby={errors.brake ? 'tesla-brake-error' : 'tesla-brake-hint'}
                    />
                  </FormField>
                </div>
              </section>
            ) : null}
          </>
        ) : null}
      </form>
    </Sheet>
  );
}
