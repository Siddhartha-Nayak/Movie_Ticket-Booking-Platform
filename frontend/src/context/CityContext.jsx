import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/endpoints';

const CityContext = createContext(null);
const CITY_STORAGE_KEY = 'cinevault_selected_city_id';

export function CityProvider({ children }) {
  const [cities, setCities] = useState([]);
  const [selectedCityId, setSelectedCityId] = useState(() => {
    const saved = localStorage.getItem(CITY_STORAGE_KEY);
    return saved ? Number(saved) : null;
  });

  useEffect(() => {
    let active = true;
    api
      .getCities()
      .then((list) => {
        if (!active) return;
        setCities(list);
        if (!selectedCityId && list.length > 0) {
          setSelectedCityId(list[0].id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const selectCity = (cityId) => {
    const id = Number(cityId);
    setSelectedCityId(id);
    localStorage.setItem(CITY_STORAGE_KEY, String(id));
  };

  const refreshCities = async () => {
    const list = await api.getCities();
    setCities(list);
    return list;
  };

  const selectedCity = cities.find((c) => c.id === selectedCityId) || cities[0] || null;

  return (
    <CityContext.Provider
      value={{
        cities,
        selectedCityId: selectedCity?.id || null,
        selectedCity,
        selectCity,
        refreshCities,
      }}
    >
      {children}
    </CityContext.Provider>
  );
}

export function useCity() {
  const ctx = useContext(CityContext);
  if (!ctx) throw new Error('useCity must be used inside CityProvider');
  return ctx;
}
