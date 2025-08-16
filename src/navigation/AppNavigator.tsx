import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Home from "../screens/Home/Home";
import CategoriesScreen from "../screens/Categories/CategoriesScreen";
import AllBudgetCategoriesScreen from "../screens/Categories/AllBudgetCategoriesScreen";

// Define the stack navigator param list types
export type HomeStackParamList = {
  HomeScreen: undefined;
  Categories: undefined;
  AllBudgetCategories: undefined;
};

const Stack = createNativeStackNavigator<HomeStackParamList>();

const HomeStack = () => {
  return (
    <Stack.Navigator
      initialRouteName="HomeScreen"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "#18192b" },
      }}
    >
      <Stack.Screen name="HomeScreen" component={Home} />
      <Stack.Screen name="Categories" component={CategoriesScreen} />
      <Stack.Screen
        name="AllBudgetCategories"
        component={AllBudgetCategoriesScreen}
      />
    </Stack.Navigator>
  );
};

export default HomeStack;
