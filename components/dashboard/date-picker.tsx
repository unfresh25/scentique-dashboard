"use client"

import React, { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';

interface DateRange {
  startDate: Date;
  endDate: Date;
}

interface DatePickerProps {
  onDateChange: (range: DateRange) => void;
  initialRange?: DateRange;
}

const getDefaultDateRange = () => {
  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  
  return {
    startDate: firstDayOfMonth,
    endDate: today
  };
};

const DatePicker: React.FC<DatePickerProps> = ({ 
  onDateChange, 
  initialRange = getDefaultDateRange()
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedRange, setSelectedRange] = useState<DateRange>(initialRange);
  const [currentMonth, setCurrentMonth] = useState(new Date(2025, 6)); // julio 2025
  const [selectionState, setSelectionState] = useState<'start' | 'end' | 'complete'>('complete');
  const [hoverDate, setHoverDate] = useState<Date | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const getDaysInMonth = (date: Date): number => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date): number => {
    const firstDay = new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    return firstDay === 0 ? 6 : firstDay - 1;
  };

  const isDateInFuture = (date: Date): boolean => {
    const today = new Date();
    today.setHours(23, 59, 59, 999); // Comparar hasta el final del día de hoy
    return date > today;
  };

  const isDateInRange = (date: Date): boolean => {
    if (selectionState === 'end' && hoverDate) {
      const start = selectedRange.startDate;
      const end = hoverDate;
      const actualStart = start <= end ? start : end;
      const actualEnd = start <= end ? end : start;
      return date >= actualStart && date <= actualEnd;
    }
    return date >= selectedRange.startDate && date <= selectedRange.endDate;
  };

  const isDateSelected = (date: Date): boolean => {
    const isStart = date.getTime() === selectedRange.startDate.getTime();
    const isEnd = selectedRange.endDate && date.getTime() === selectedRange.endDate.getTime();
    
    if (selectionState === 'end' && hoverDate) {
      const isHoverEnd = date.getTime() === hoverDate.getTime();
      return isStart || isHoverEnd;
    }
    
    return isStart || isEnd;
  };

  const handleDateClick = (date: Date) => {
    // No permitir clic en fechas futuras
    if (isDateInFuture(date)) {
      return;
    }

    if (selectionState === 'complete' || selectionState === 'start') {
      setSelectedRange({ startDate: date, endDate: date });
      setSelectionState('end');
      setHoverDate(null);
    } else if (selectionState === 'end') {
      const start = selectedRange.startDate;
      const end = date;
      
      if (start <= end) {
        setSelectedRange({ startDate: start, endDate: end });
      } else {
        setSelectedRange({ startDate: end, endDate: start });
      }
      
      setSelectionState('complete');
      setHoverDate(null);
    }
  };

  const handleDateHover = (date: Date) => {
    // No permitir hover en fechas futuras
    if (isDateInFuture(date)) {
      setHoverDate(null);
      return;
    }

    if (selectionState === 'end') {
      setHoverDate(date);
    }
  };

  const navigateMonth = (direction: number) => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(currentMonth.getMonth() + direction);
    setCurrentMonth(newMonth);
  };

  const renderCalendar = (monthOffset: number = 0) => {
    const month = new Date(currentMonth);
    month.setMonth(currentMonth.getMonth() + monthOffset);
    
    const daysInMonth = getDaysInMonth(month);
    const firstDay = getFirstDayOfMonth(month);
    const days: React.ReactNode[] = [];
    
    const monthNames = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
    ];
    
    const dayNames = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="w-8 h-8"></div>);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(month.getFullYear(), month.getMonth(), day);
      const isInRange = isDateInRange(date);
      const isSelected = isDateSelected(date);
      const isToday = date.toDateString() === new Date().toDateString();
      const isFuture = isDateInFuture(date);

      days.push(
        <button
          key={day}
          onClick={() => handleDateClick(date)}
          onMouseEnter={() => handleDateHover(date)}
          disabled={isFuture}
          className={`
            w-8 h-8 text-sm rounded flex items-center justify-center transition-colors relative
            ${isFuture 
              ? 'text-gray-300 cursor-not-allowed' 
              : 'cursor-pointer hover:bg-blue-100'
            }
            ${isSelected && !isFuture ? 'bg-blue-600 text-white hover:bg-blue-700' : ''}
            ${isInRange && !isSelected && !isFuture ? 'bg-blue-100 text-blue-600' : ''}
            ${isToday && !isSelected && !isInRange && !isFuture ? 'bg-gray-200' : ''}
            ${selectionState === 'end' && !isFuture ? 'cursor-pointer' : ''}
          `}
        >
          {day}
        </button>
      );
    }

    return (
      <div className="p-3">
        <div className="flex items-center justify-between mb-4">
          {monthOffset === 0 && (
            <button
              onClick={() => navigateMonth(-1)}
              className="p-1 hover:bg-gray-100 rounded"
            >
              ←
            </button>
          )}
          <h3 className="font-medium capitalize">
            {monthNames[month.getMonth()]} {month.getFullYear()}
          </h3>
          {monthOffset === 1 && (
            <button
              onClick={() => navigateMonth(1)}
              className="p-1 hover:bg-gray-100 rounded"
            >
              →
            </button>
          )}
        </div>
        
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map(day => (
            <div key={day} className="text-xs text-gray-500 text-center font-medium p-1">
              {day}
            </div>
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-1">
          {days}
        </div>
      </div>
    );
  };

  const applyRange = () => {
    if (selectedRange.startDate && selectedRange.endDate) {
      onDateChange(selectedRange);
      setIsOpen(false);
      setSelectionState('complete');
    }
  };

  const cancel = () => {
    setIsOpen(false);
    setSelectedRange(initialRange);
    setSelectionState('complete');
    setHoverDate(null);
  };

  const resetSelection = () => {
    setSelectionState('start');
    setHoverDate(null);
  };

  const quickOptions = [
    {
      label: 'Hoy',
      getValue: () => {
        const today = new Date();
        return { startDate: today, endDate: today };
      }
    },
    {
      label: 'Últimos 7 días',
      getValue: () => {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - 6);
        return { startDate: start, endDate: end };
      }
    },
    {
      label: 'Últimos 30 días',
      getValue: () => {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - 29);
        return { startDate: start, endDate: end };
      }
    },
    {
      label: 'Este mes',
      getValue: () => {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        // Si el último día del mes es futuro, usar hoy como fecha final
        const today = new Date();
        return { 
          startDate: start, 
          endDate: end > today ? today : end 
        };
      }
    }
  ];

  const handleQuickOption = (option: typeof quickOptions[0]) => {
    const range = option.getValue();
    setSelectedRange(range);
    setCurrentMonth(range.startDate);
    setSelectionState('complete');
    setHoverDate(null);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="cursor-pointer flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg bg-white hover:bg-gray-50 transition-colors text-sm"
      >
        <Calendar className="w-4 h-4 text-gray-500" />
        <span>
          {formatDate(selectedRange.startDate)} - {formatDate(selectedRange.endDate)}
        </span>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-max">
          <div className="flex">
            <div className="border-r border-gray-200 p-4 w-48">
              <h4 className="font-medium text-sm text-gray-900 mb-3">Rango rápido</h4>
              <div className="space-y-1">
                {quickOptions.map((option) => (
                  <button
                    key={option.label}
                    onClick={() => handleQuickOption(option)}
                    className="cursor-pointer w-full text-left px-2 py-1 text-sm text-gray-700 hover:bg-gray-100 rounded"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4">
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={formatDate(selectedRange.startDate)}
                    readOnly
                    className="px-3 py-1 border border-gray-300 rounded text-sm w-32"
                  />
                  <span className="text-gray-500">→</span>
                  <input
                    type="text"
                    value={selectedRange.endDate ? formatDate(selectedRange.endDate) : ''}
                    readOnly
                    className="px-3 py-1 border border-gray-300 rounded text-sm w-32"
                  />
                </div>
              </div>

              <div className="flex">
                {renderCalendar(0)}
                <div className="border-l border-gray-200"></div>
                {renderCalendar(1)}
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 mt-4">
                <button
                  onClick={cancel}
                  className="cursor-pointer px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded"
                >
                  Cancelar
                </button>
                <button
                  onClick={applyRange}
                  disabled={!selectedRange.startDate || !selectedRange.endDate || selectionState !== 'complete'}
                  className="cursor-pointer px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Aplicar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatePicker;